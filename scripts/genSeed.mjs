// Generates supabase/seed.sql from the verified IUBAT dataset.
// Real data only: departments, programs, faculty, official information.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '..', 'src', 'lib', 'iubatData.js');
const raw = fs.readFileSync(dataPath, 'utf8').replace(/^export /gm, '');
const mod = { exports: {} };
const fn = new Function('module', 'exports', raw + '\nmodule.exports={university,colleges,departments,programs,facultyGroups,visitingFaculty,facultyRoles,officialInformation};');
fn(mod, mod.exports);
const { colleges, departments, programs, facultyGroups, visitingFaculty, facultyRoles } = mod.exports;

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const esc = (s) => String(s ?? '').replace(/'/g, "''");

const out = [];
out.push('-- IUBAT CAMPUS seed — real, verified institutional data. Idempotent.');
out.push('');

// departments
out.push('-- Departments');
for (const d of departments) {
  out.push(`insert into departments (id, name, short, college) values ('${d.key}', '${esc(d.name)}', '${esc(d.short)}', '${esc(d.college)}') on conflict (id) do nothing;`);
}
out.push('');

// programs
out.push('-- Programs');
for (const p of programs) {
  const lvl = esc(p.level || '');
  const dept = p.dept || null;
  out.push(`insert into programs (id, name, level, dept) values ('${slug(p.name)}', '${esc(p.name)}', '${lvl}', ${dept ? `'${dept}'` : 'null'}) on conflict (id) do nothing;`);
}
out.push('');

// faculty
out.push('-- Faculty (research-derived; verification tracked)');
const titleOf = (name) => (/^prof/i.test(name) ? 'Professor' : (/^dr\.?$/i.test(name) ? 'Faculty' : 'Faculty'));
const insertFaculty = (name, deptKey, status) => {
  const id = 'fac-' + slug(name);
  const dept = deptKey || null;
  const deptCollege = deptKey ? departments.find((d) => d.key === deptKey)?.college : null;
  const collegeName = deptCollege ? colleges.find((c) => c.key === deptCollege)?.name || null : null;
  const title = titleOf(name);
  const role = facultyRoles[name] || null;
  out.push(
    `insert into faculty (id, name, department, college, title, role, status, verification_status, source_type) values ('${id}', '${esc(name)}', ${dept ? `'${dept}'` : 'null'}, ${collegeName ? `'${esc(collegeName)}'` : 'null'}, '${title}', ${role ? `'${esc(role)}'` : 'null'}, '${status}', 'needs-verification', 'research') on conflict (id) do nothing;`
  );
};
for (const [deptKey, names] of Object.entries(facultyGroups)) {
  for (const n of names) insertFaculty(n, deptKey, 'regular');
}
for (const n of visitingFaculty) insertFaculty(n, null, 'visiting');
out.push('');

out.push('-- NOTE: clubs placeholder lines above are no-ops. Use the Admin panel or SQL to add real clubs.');
fs.writeFileSync(path.join(__dirname, '..', 'supabase', 'seed.sql'), out.join('\n'));
console.log('Generated supabase/seed.sql with', Object.values(facultyGroups).reduce((s, a) => s + a.length, 0) + visitingFaculty.length, 'faculty +', departments.length, 'departments +', programs.length, 'programs.');
