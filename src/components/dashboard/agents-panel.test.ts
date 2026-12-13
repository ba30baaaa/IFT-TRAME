import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("questions rapides : libellés métier, groupe persistant et envoi protégé", () => {
  // Vérification statique hors ligne : ne monte pas les actions serveur du panneau.
  const source = readFileSync("src/components/dashboard/agents-panel.tsx", "utf8");
  for (const label of ["Bilan global des participations ?", "Thèmes des derniers bilans ?",
    "Liste des communautés actives ?", "Communautés sans activité récente ?",
    "Prochains événements prévus ?", "Y a-t-il des conflits de salle ?",
    "Conventions actives ou à renouveler ?", "Quelles échéances approchent ?"]) {
    assert.ok(source.includes(label));
  }
  const selection = source.indexOf('aria-label="Choisir un agent"');
  const quickQuestions = source.indexOf("aria-label={`Questions rapides");
  const conversation = source.indexOf('<section aria-label="Conversation"');
  assert.ok(selection < quickQuestions && quickQuestions < conversation);
  const group = source.slice(quickQuestions, conversation);
  assert.match(group, /suggestions\[agent\]\.map/);
  assert.match(group, /disabled=\{pending\}/);
  assert.match(group, /onClick=\{\(\) => void ask\(question\)\}/);
  assert.equal(group.includes("!turns.length"), false);
});
