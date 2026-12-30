import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { escapeCsvCell, buildCsvContent } from "../src/lib/csv";

describe("src/lib/csv", () => {
  it("passes plain strings and numbers untouched", () => {
    assert.equal(escapeCsvCell("Kamera Sony"), "Kamera Sony");
    assert.equal(escapeCsvCell(150000), "150000");
    assert.equal(escapeCsvCell(null), "");
    assert.equal(escapeCsvCell(undefined), "");
  });

  it("quotes cells containing commas, quotes, or newlines", () => {
    assert.equal(escapeCsvCell('Lensa "50mm", f/1.8'), '"Lensa ""50mm"", f/1.8"');
    assert.equal(escapeCsvCell("Baris 1\nBaris 2"), '"Baris 1\nBaris 2"');
  });

  it("neutralizes spreadsheet formula injection prefixes", () => {
    assert.equal(escapeCsvCell("=SUM(A1:A5)"), "'=SUM(A1:A5)");
    assert.equal(escapeCsvCell("+cmd|' /C calc'!A0"), "'+cmd|' /C calc'!A0");
    assert.equal(escapeCsvCell("-10+2"), "'-10+2");
    assert.equal(escapeCsvCell("@HYPERLINK"), "'@HYPERLINK");
  });

  it("builds CRLF-delimited CSV tables", () => {
    const csv = buildCsvContent(
      ["Produk", "Nominal"],
      [
        ["Kamera, A7", 100000],
        ["Tripod", 25000],
      ]
    );
    assert.equal(csv, 'Produk,Nominal\r\n"Kamera, A7",100000\r\nTripod,25000');
  });

  it("escapes tab/CR formula prefixes and handles empty row arrays", () => {
    assert.equal(escapeCsvCell("\t=1+1"), "'\t=1+1");
    assert.equal(escapeCsvCell("\rSUM(A1)"), '"\'\rSUM(A1)"');
    assert.equal(buildCsvContent(["Nama", "Harga"], []), "Nama,Harga");
  });
});
