const fs = require("fs");
const data = JSON.parse(fs.readFileSync("data/scenes.json", "utf8"));
const byId = Object.fromEntries(data.scenes.map((s) => [s.id, s]));
let problems = 0;

for (const s of data.scenes) {
    if (!fs.existsSync(s.image)) { console.log(`Missing photo: ${s.image} (${s.id})`); problems++; }
    for (const l of s.links || []) {
        const target = byId[l.to];
        if (!target) { console.log(`${s.id} links to unknown scene "${l.to}"`); problems++; continue; }
        if (!(target.links || []).some((b) => b.to === s.id)) {
            console.log(`No link back: ${s.id} -> ${l.to}`); problems++;
        }
    }
}
console.log(problems ? `${problems} problem(s)` : "scenes.json looks good");
