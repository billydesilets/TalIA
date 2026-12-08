import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app";
import { createMemoryStore } from "../store/memory";

beforeAll(() => {
  process.env.JWT_ACCESS_SECRET = "test-access";
  process.env.JWT_REFRESH_SECRET = "test-refresh";
});

const particulier = {
  accountType: "particulier",
  firstName: "Billy",
  lastName: "Exemple",
  phone: "819 555-0100",
  email: "billy@exemple.com",
  password: "motdepasse123",
};

function newApp() {
  return createApp(createMemoryStore());
}

async function register(app: ReturnType<typeof newApp>, body: object = particulier) {
  return request(app).post("/auth/register").send(body);
}

describe("création de compte", () => {
  it("crée un particulier et renvoie son profil sans rôle", async () => {
    const res = await register(newApp());
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ firstName: "Billy", lastName: "Exemple", phone: "819 555-0100", roles: [] });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.accessToken).toBeTruthy();
  });

  it("exige le nom de l'entreprise pour un compte entreprise", async () => {
    const app = newApp();
    expect((await register(app, { ...particulier, accountType: "entreprise" })).status).toBe(400);
    const ok = await register(app, { ...particulier, accountType: "entreprise", companyName: "Gestion ABC inc." });
    expect(ok.status).toBe(201);
    expect(ok.body.user.companyName).toBe("Gestion ABC inc.");
  });

  it("refuse un courriel déjà utilisé, peu importe les majuscules", async () => {
    const app = newApp();
    await register(app);
    expect((await register(app, { ...particulier, email: "BILLY@exemple.com" })).status).toBe(409);
  });

  it("refuse un mot de passe de moins de 8 caractères", async () => {
    expect((await register(newApp(), { ...particulier, password: "court" })).status).toBe(400);
  });
});

describe("connexion", () => {
  it("connecte avec le bon mot de passe", async () => {
    const app = newApp();
    await register(app);
    const res = await request(app).post("/auth/login").send({ email: "billy@exemple.com", password: "motdepasse123" });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
  });

  it("refuse un mauvais mot de passe ou un compte inconnu avec le même message", async () => {
    const app = newApp();
    await register(app);
    const bad = await request(app).post("/auth/login").send({ email: "billy@exemple.com", password: "pasbon123" });
    const unknown = await request(app).post("/auth/login").send({ email: "personne@exemple.com", password: "pasbon123" });
    expect(bad.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(bad.body.error).toBe(unknown.body.error);
  });
});

describe("choix du rôle", () => {
  it("refuse sans jeton", async () => {
    await request(newApp()).get("/me").expect(401);
  });

  it.each([
    ["proprietaire", ["proprietaire"]],
    ["locataire", ["locataire"]],
    ["les_deux", ["proprietaire", "locataire"]],
  ])("choix %s donne les rôles %j", async (choice, roles) => {
    const app = newApp();
    const { body } = await register(app);
    const auth = { Authorization: `Bearer ${body.accessToken}` };
    expect((await request(app).put("/me/role").set(auth).send({ choice }).expect(200)).body.roles).toEqual(roles);
    expect((await request(app).get("/me").set(auth).expect(200)).body.roles).toEqual(roles);
  });

  it("refuse un choix inconnu", async () => {
    const app = newApp();
    const { body } = await register(app);
    await request(app).put("/me/role").set({ Authorization: `Bearer ${body.accessToken}` }).send({ choice: "admin" }).expect(400);
  });
});
