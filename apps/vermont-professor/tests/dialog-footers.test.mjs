import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

test("each Professor dialog supplies an end-aligned A1 button container in its footer", async () => {
  const folder = new URL("../components/", import.meta.url);
  let dialogs = 0;
  for (const file of await readdir(folder)) {
    if (!file.endsWith(".tsx")) continue;
    const source = ts.createSourceFile(
      file,
      await readFile(new URL(file, folder), "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const nodes = [];
    function collect(node) {
      nodes.push(node);
      ts.forEachChild(node, collect);
    }
    collect(source);
    for (const node of nodes) {
      if (!ts.isJsxOpeningElement(node) || node.tagName.getText() !== "Dialog")
        continue;
      dialogs++;
      const footer = node.attributes.properties.find(
        (p) => p.name?.getText() === "footer",
      );
      let content = footer?.initializer?.expression;
      if (content && ts.isIdentifier(content))
        content = nodes.find(
          (n) =>
            ts.isVariableDeclaration(n) &&
            n.name.getText() === content.getText(),
        )?.initializer;
      while (content && ts.isParenthesizedExpression(content))
        content = content.expression;
      assert.ok(
        content && ts.isJsxElement(content),
        file + " needs dialog footer actions",
      );
      assert.equal(
        content.openingElement.tagName.getText(),
        "ButtonContainer",
        file,
      );
      assert.equal(
        content.openingElement.attributes.properties.find(
          (p) => p.name?.getText() === "align",
        )?.initializer?.text,
        "end",
        file,
      );
    }
  }
  assert.ok(dialogs > 0);
});
