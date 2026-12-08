import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { LEGAL_VERSION } from "@talai/shared";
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
  acceptedTermsVersion: LEGAL_VERSION,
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

describe("consentement et vie privée (Loi 25)", () => {
  it("refuse la création de compte sans accepter les conditions courantes", async () => {
    const { acceptedTermsVersion: _omis, ...sansConsentement } = particulier;
    expect((await register(newApp(), sansConsentement)).status).toBe(400);
    expect((await register(newApp(), { ...particulier, acceptedTermsVersion: "2000-01-01" })).status).toBe(400);
  });

  it("garde la preuve du consentement et refuse les nouvelles par défaut", async () => {
    const res = await register(newApp());
    expect(res.body.user.consents).toMatchObject({ termsVersion: LEGAL_VERSION, newsletter: false, newsletterUpdatedAt: null });
    expect(Date.parse(res.body.user.consents.termsAcceptedAt)).not.toBeNaN();
  });

  it("permet de retirer le consentement aux nouvelles en tout temps", async () => {
    const app = newApp();
    const { body } = await register(app, { ...particulier, newsletter: true });
    expect(body.user.consents.newsletter).toBe(true);
    const auth = { Authorization: `Bearer ${body.accessToken}` };
    const res = await request(app).put("/me/consentements").set(auth).send({ newsletter: false }).expect(200);
    expect(res.body.consents.newsletter).toBe(false);
  });

  it("exporte les données du compte en JSON, sans le mot de passe", async () => {
    const app = newApp();
    const { body } = await register(app);
    const res = await request(app).get("/me/export").set({ Authorization: `Bearer ${body.accessToken}` }).expect(200);
    expect(res.body.compte.email).toBe("billy@exemple.com");
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });

  it("supprime le compte seulement avec le bon mot de passe", async () => {
    const app = newApp();
    const { body } = await register(app);
    const auth = { Authorization: `Bearer ${body.accessToken}` };
    await request(app).delete("/me").set(auth).send({ password: "pasbon123" }).expect(401);
    await request(app).delete("/me").set(auth).send({ password: "motdepasse123" }).expect(204);
    await request(app).get("/me").set(auth).expect(404);
    await request(app).post("/auth/login").send({ email: "billy@exemple.com", password: "motdepasse123" }).expect(401);
  });
});
