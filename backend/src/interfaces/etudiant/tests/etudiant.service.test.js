import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculerStatutPresence,
  calculerTauxAssiduite,
  comparerHashSecurise,
  estDansFenetrePointage,
  hacherSecret,
  normaliserCodeCourt,
  validerIdPositif,
  validerMotifJustification,
  verifierSecretValide,
} from "../services/etudiant.service.js";

describe("Service étudiant — logique métier et sécurité", () => {
  it("hacherSecret produit une empreinte SHA-256 hexadécimale déterministe", () => {
    const h1 = hacherSecret("jeton-test");
    const h2 = hacherSecret("jeton-test");
    const h3 = hacherSecret("autre-jeton");
    assert.equal(h1.length, 64);
    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
  });

  it("comparerHashSecurise compare correctement en temps constant", () => {
    const h1 = hacherSecret("ABC123");
    const h2 = hacherSecret("ABC123");
    const h3 = hacherSecret("DEF456");
    assert.equal(comparerHashSecurise(h1, h2), true);
    assert.equal(comparerHashSecurise(h1, h3), false);
    assert.equal(comparerHashSecurise(h1, "court"), false);
  });

  it("normaliserCodeCourt nettoie les espaces et refuse les formats invalides", () => {
    assert.equal(normaliserCodeCourt(" a1b2c3 "), "A1B2C3");
    assert.equal(normaliserCodeCourt("A1 B2 C3"), "A1B2C3");
    assert.equal(normaliserCodeCourt("ZZZZZZ"), null);
    assert.equal(normaliserCodeCourt("12345"), null);
    assert.equal(normaliserCodeCourt("1234567"), null);
    assert.equal(normaliserCodeCourt(null), null);
  });

  it("validerIdPositif accepte uniquement des entiers positifs sûrs", () => {
    assert.equal(validerIdPositif("42"), 42);
    assert.equal(validerIdPositif(7), 7);
    assert.equal(validerIdPositif("0"), null);
    assert.equal(validerIdPositif("-5"), null);
    assert.equal(validerIdPositif("12abc"), null);
    assert.equal(validerIdPositif([42]), null);
    assert.equal(validerIdPositif({ id: 42 }), null);
  });

  it("calculerStatutPresence distingue présent / retard aux bornes exactes (P1-F14 / L06)", () => {
    const debut = "2026-12-27T09:00:00.000Z";
    assert.equal(calculerStatutPresence("2026-12-27T09:14:59.000Z", debut, 15), "present");
    assert.equal(calculerStatutPresence("2026-12-27T09:15:00.000Z", debut, 15), "present");
    assert.equal(calculerStatutPresence("2026-12-27T09:15:01.000Z", debut, 15), "retard");
  });

  it("estDansFenetrePointage applique le délai de grâce côté serveur (P1-F27 / RC-32)", () => {
    const fin = "2026-12-27T11:00:00.000Z";
    assert.equal(estDansFenetrePointage("2026-12-27T11:09:59.000Z", fin, 10), true);
    assert.equal(estDansFenetrePointage("2026-12-27T11:10:00.000Z", fin, 10), false);
    assert.equal(estDansFenetrePointage("2026-12-27T11:15:00.000Z", fin, 10), false);
  });

  it("verifierSecretValide valide un jeton actif et refuse expiré, erroné ou manquant (L01-L03)", () => {
    const maintenant = new Date("2026-12-27T09:05:00.000Z");
    const expireFutur = new Date("2026-12-27T09:05:30.000Z");
    const expirePasse = new Date("2026-12-27T09:04:59.000Z");
    const hash = hacherSecret("bon-jeton");

    assert.equal(verifierSecretValide("bon-jeton", hash, expireFutur, maintenant).valide, true);
    assert.equal(verifierSecretValide("bon-jeton", hash, expirePasse, maintenant).valide, false);
    assert.equal(verifierSecretValide("ancien-jeton", hash, expireFutur, maintenant).valide, false);
    assert.equal(verifierSecretValide("", hash, expireFutur, maintenant).valide, false);
    assert.equal(verifierSecretValide("bon-jeton", null, null, maintenant).valide, false);
  });

  it("calculerTauxAssiduite gère 0 séance sans division par zéro (L07)", () => {
    assert.equal(calculerTauxAssiduite(0, 0, 0), null);
    assert.equal(calculerTauxAssiduite(2, 1, 4), 75);
    assert.equal(calculerTauxAssiduite(5, 0, 5), 100);
    assert.equal(calculerTauxAssiduite(0, 0, 3), 0);
  });

  it("validerMotifJustification vérifie présence, longueur minimale et maximale", () => {
    assert.equal(validerMotifJustification("").valide, false);
    assert.equal(validerMotifJustification("abc").valide, false);
    assert.equal(validerMotifJustification("x".repeat(1001)).valide, false);
    const ok = validerMotifJustification("  Rendez-vous médical urgent.  ");
    assert.equal(ok.valide, true);
    assert.equal(ok.motif, "Rendez-vous médical urgent.");
  });
});
