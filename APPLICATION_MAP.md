# Application map
| Menu | Frontend (client/src/modules) | Backend (server/src/modules) | Tables |
|---|---|---|---|
| Login | auth | auth | users, sessions |
| Dashboard | dashboard | dashboard | employee_snapshots, plan_records |
| Ideal Plan | ideal-plan | ideal-plan | plan_records, upload_history, volume_records, volume_history |
| MP Budget | mp-budget | mp-budget | budget_plan_records, recruitment_plan_records, department_master, employee_type_mappings, mp_budget_history, mp_budget_uploads |
| Relieve vs Recruit | relieve-recruit | relieve-recruit | employees, plans, budget, recruitment, volume, departments |
| Admin | admin | admin | users, employee_snapshots, plan_records, upload_history, edit_history, delete_history |

Each table has `record_key` and a JSON column `data`. The `databases` table is left from the first version.
