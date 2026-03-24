const fs = require('fs');
const { getCSSLanguageService, TextDocument } = require('vscode-css-languageservice');

const code = fs.readFileSync('style.css', 'utf-8');
const document = TextDocument.create('file://style.css', 'css', 1, code);
const ls = getCSSLanguageService();
const stylesheet = ls.parseStylesheet(document);
const diagnostics = ls.doValidation(document, stylesheet);

console.log(JSON.stringify(diagnostics, null, 2));
