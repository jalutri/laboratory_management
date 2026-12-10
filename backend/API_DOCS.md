# LIMS BMI — RESTful API Documentation

Base URL: `http://localhost:8000/api`  
Authentication: **Laravel Sanctum** (`Authorization: Bearer <token>`)

## Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/login` (or `/auth/login`) | Authenticate & issue Sanctum token |
| `GET` | `/user` (or `/auth/me`) | Get authenticated user profile & RBAC permissions |
| `POST` | `/logout` (or `/auth/logout`) | Revoke active token |

## Sample Receiving & Registration
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/samples` | List samples (supports `search`, `status`, `priority`, `material_type_id`, `per_page`) |
| `POST` | `/samples` | Register sample (auto-generates `SMP-YYYY-XXXX`, supports file attachments) |
| `GET` | `/samples/{id}` | View sample details, attachments, and test requests |
| `PUT` | `/samples/{id}` | Update sample metadata/status |
| `POST` | `/samples/{id}/assign-testing` | Create test request with multiple parameters |

## Material Quality Testing & Approval Workflow
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/test-requests` | List test requests |
| `POST` | `/test-requests` | Create test request |
| `GET` | `/test-results` | List test results (supports `sample_id`, `status`, `category`) |
| `POST` | `/test-results` | Record test result (validates calibrated equipment & snapshots specification version) |
| `GET` | `/test-results/{id}` | View test result, approval history, and revisions |
| `PUT` | `/test-results/{id}` | Update draft/returned result (creates `ResultRevision`) |
| `POST` | `/test-results/{id}/submit` | **Analyst:** Submit result (`pending_supervisor_review`) |
| `POST` | `/test-results/{id}/verify` | **Supervisor:** Verify result (`pending_manager_approval`) |
| `POST` | `/test-results/{id}/return` | **Supervisor/Manager:** Return result with required comment |
| `POST` | `/test-results/{id}/approve` | **QA/QC Manager:** Approve result (`approved`) |
| `POST` | `/test-results/{id}/request-retest` | **QA/QC Manager:** Request retest (`retest_required`) |

## Laboratory Equipment & Calibration
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/equipment` | List equipment |
| `POST` | `/equipment` | Register equipment |
| `GET` | `/equipment/{id}` | View equipment details |
| `PUT` | `/equipment/{id}` | Update equipment status/location |
| `GET` | `/equipment/{id}/usage` | View equipment usage history |
| `GET` | `/calibrations` | List calibration records |
| `POST` | `/calibrations` | Record calibration & update equipment calibration status |
| `GET` | `/calibration-schedules` | List calibration schedules |
| `GET` | `/maintenance` | List maintenance records |
| `POST` | `/maintenance` | Record maintenance |

## Laboratory Reporting
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/reports` | List reports |
| `POST` | `/reports/generate` | Generate report from **approved** test results only |
| `GET` | `/reports/{id}` | View report & version history |
| `GET` | `/reports/{id}/pdf` | Generate & download PDF report |

## Common System Services
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/users` | List users (Admin) |
| `POST` | `/users` | Create user (Admin) |
| `PUT` | `/users/{id}` | Update user / activate / deactivate / assign role (Admin) |
| `GET` | `/roles` | List roles & permissions (Admin) |
| `GET` | `/permissions` | List permissions (Admin) |
| `GET` | `/notifications` | Get user notifications |
| `PATCH` | `/notifications/{id}/read` | Mark notification as read |
| `GET` | `/audit-logs` | View immutable audit trail |
| `GET` | `/master-data` | Retrieve master data (products, materials, parameters, specs, units, departments) |
| `POST` | `/master-data/specifications` | Create new versioned specification with effective dates |
