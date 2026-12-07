# ប្រព័ន្ធតាមដានផែនការផលិតកម្ម (កំណែបំបែកឯកសារ)

បើកដោយចុចពីរដង **index.html** (ត្រូវទុកថត css/ និង js/ នៅជាប់គ្នា · ត្រូវការអ៊ីនធឺណិតសម្រាប់ Excel (SheetJS) និង font)។
ទិន្នន័យរក្សាក្នុង browser (localStorage + IndexedDB សម្រាប់រូប) ដូច្នេះសូមចុច **Backup** ជាប្រចាំ។

## ផែនទីឯកសារ

| ឯកសារ | មាតិកា |
|---|---|
| index.html | HTML + dialog ទាំងអស់ + បញ្ជីផ្ទុក script |
| css/base.css | layout, តារាង, dialog, sidebar, print |
| css/theme.css | ពណ៌ light/dark, font, ប៊ូតុង |
| css/features.css | រចនាបថមុខងារថ្មី (chip, កាត, Gantt, Dashboard) |
| js/01-core.js | state សកល (rows, hol, hist), `calc`, `stat`, `lateLv`, តម្រៀប |
| js/02-line-monitor.js | ផ្ទាំង «តាមដាន Line» |
| js/03-allocation.js | ចែក Sewing ទៅ Contract |
| js/04-daily-log.js | ទំព័រកត់ត្រាប្រចាំថ្ងៃ |
| js/05-archive-upload.js | ខែ · Archive · Upload ម្តងមួយ Line |
| js/06-daily-template-xlsx.js | Template Excel ប្រចាំថ្ងៃ + ម៉ាស៊ីនសរសេរ .xlsx |
| js/07-images.js | រូប Style (IndexedDB) |
| js/08-sidebar.js | ម៉ឺនុយចំហៀង |
| js/09-print-risk.js | Print តាម Line/Style |
| js/10-table-render.js | `render()` តារាងចម្បង + ពិនិត្យទិន្នន័យ |
| js/11-form-holidays.js | Form កែ/បន្ថែម · ថ្ងៃឈប់ · `persist()` |
| js/12-excel-import-export.js | Upload Template · ប្រៀបធៀប · Export |
| js/13-backup-restore.js | Backup · Restore · Undo |
| js/14-feature-filters-cards.js | ច្រោះរហ័ស · ពណ៌ចំណាំ · កាត |
| js/15-feature-gantt.js | Gantt |
| js/16-feature-dashboard.js | Dashboard |
| js/17-feature-allocation-history.js | 🧾 ប្រវត្តិចែក Sewing |
| js/18-feature-daily-report.js | 📋 ចម្លងរបាយការណ៍ប្រចាំថ្ងៃ |
| js/20-feature-allocation-audit.js | 🔎 ពិនិត្យ/លុបការចែក Sewing គ្រប់ Contract |
| js/19-my-features.js | **កន្លែងបន្ថែមមុខងារថ្មីរបស់អ្នក** |
| js/22-report-upload.js | 📥 Upload Excel Daily Report (Cutting/TCP/Sewing/Ironing/Packing) — ដាច់ដោយឡែក, key `prod_rpt` |
| js/99-init.js | ចាប់ផ្តើមកម្មវិធី (ត្រូវនៅចុងក្រោយ) |

## ច្បាប់សំខាន់
1. ជា script ធម្មតា (មិនមែន ES module) ដើម្បីដំណើរការពេលបើកជា file:// — អថេរ/function ចែករំលែកគ្នាតាមលំដាប់ក្នុង index.html។
2. លំដាប់ផ្ទុកមានសារៈសំខាន់៖ ឯកសារក្រោយអាចប្រើអ្វីដែលឯកសារមុនកំណត់។ **99-init.js ត្រូវនៅចុងក្រោយ**។
3. ពេលកែទិន្នន័យ ត្រូវហៅ `persist()` (រក្សាទុក) ហើយ `render()` (គូរឡើងវិញ)។ ប្រើ `setPrev()` មុនកែ ដើម្បីឱ្យប៊ូតុង ត្រឡប់ ដំណើរការ។
4. លទ្ធផល text ពី user ត្រូវ `esc()` មុនដាក់ក្នុង innerHTML។

## បន្ថែមមុខងារថ្មី (ជំហាន)
1. សរសេរ function ក្នុង `js/19-my-features.js` (ឬបង្កើត `js/20-xxx.js` រួចបន្ថែម `<script src>` មុន 99-init.js)។
2. បន្ថែមប៊ូតុងក្នុង HTML ឬក្នុង template string របស់ទំព័រដែលពាក់ព័ន្ធ (`onclick="ឈ្មោះFunction()"`)។
3. ប្រើ `msg("...")` បង្ហាញសារ, `rows` ជាទិន្នន័យ Contract, `daily` ជាកត់ត្រាប្រចាំថ្ងៃ។

## កន្លែងរកកំហុស
- Console: F12 → Console មើលសារ error ក្រហម ឈ្មោះឯកសារ:ជួរ បង្ហាញភ្លាម។
- ទិន្នន័យ localStorage keys: prod, prod_daily, prod_arch, prod_hist, prod_hol, prod_ui, prod_cols, prod_cv ...
