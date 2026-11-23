const fs = require("fs");
const path = require("path");

function asciiString(buffer, offset, length) {
  return buffer.toString("ascii", offset, offset + length).replace(/\0/g, "").trim();
}

function inspect(fileName) {
  const filePath = path.resolve(fileName);
  const buffer = fs.readFileSync(filePath);
  return {
    file: fileName,
    bytes: buffer.length,
    title: asciiString(buffer, 0, 12),
    gameCode: asciiString(buffer, 12, 4),
    makerCode: asciiString(buffer, 16, 2),
    arm9: { offset: buffer.readUInt32LE(0x20), size: buffer.readUInt32LE(0x2c) },
    arm7: { offset: buffer.readUInt32LE(0x30), size: buffer.readUInt32LE(0x3c) },
    fat: { offset: buffer.readUInt32LE(0x48), size: buffer.readUInt32LE(0x4c) },
    filenameTable: { offset: buffer.readUInt32LE(0x40), size: buffer.readUInt32LE(0x44) },
    assetExtraction: "disabled",
    assetLicenseStatus: "requires written authorization",
  };
}

const roms = fs.readdirSync(process.cwd())
  .filter((name) => name.toLowerCase().endsWith(".nds"))
  .sort()
  .map(inspect);

const output = {
  tool: "nds-inventory-only",
  purpose: "Document local ROM metadata without exporting proprietary assets",
  roms,
};

fs.mkdirSync(path.join(process.cwd(), "database"), { recursive: true });
fs.writeFileSync(
  path.join(process.cwd(), "database", "nds_inventory.json"),
  JSON.stringify(output, null, 2),
);

console.log(JSON.stringify(output, null, 2));
