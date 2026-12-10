# LIMS BMI — Laravel Backend

RESTful API backend for the **Laboratory Information Management System (LIMS)** of **PT Bumi Menara Internusa** (Fish, Shrimp, and Crab QA/QC Laboratory).

## Requirements
- PHP >= 8.0.2 (with `pdo_mysql`, `pdo_sqlite`, `mbstring`, `openssl`)
- Composer
- MySQL / MariaDB

## Installation

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Configure MySQL in `.env`:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=lims_bmi
DB_USERNAME=root
DB_PASSWORD=
```

Run migrations and seeders:
```bash
php artisan migrate --seed
php artisan serve
```

The API will be available at `http://localhost:8000/api`.

## Demo Accounts (Password: `Password123!`)
| Role | Email |
|------|-------|
| Laboratory Analyst | `sarah.j@bmi.co.id` |
| Laboratory Supervisor | `ahmad.h@bmi.co.id` |
| QA/QC Manager | `dewi.s@bmi.co.id` |
| System Administrator | `budi.p@bmi.co.id` |

## Running Tests
```bash
php artisan test
```

See [API_DOCS.md](./API_DOCS.md) for full endpoint reference.
