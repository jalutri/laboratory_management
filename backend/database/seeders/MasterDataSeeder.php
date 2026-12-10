<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\Equipment;
use App\Models\EquipmentCategory;
use App\Models\MaterialType;
use App\Models\Product;
use App\Models\Specification;
use App\Models\Supplier;
use App\Models\TestCategory;
use App\Models\TestMethod;
use App\Models\TestParameter;
use App\Models\Unit;
use Illuminate\Database\Seeder;

class MasterDataSeeder extends Seeder
{
    public function run(): void
    {
        // Departments
        Department::updateOrCreate(['code' => 'LAB'], ['name' => 'Quality Control Laboratory', 'description' => 'Microbiology, Chemical & Physical Testing']);
        Department::updateOrCreate(['code' => 'QAQC'], ['name' => 'QA/QC Assurance', 'description' => 'Quality Assurance & Disposition']);
        Department::updateOrCreate(['code' => 'IT'], ['name' => 'Information Technology', 'description' => 'System Administration']);

        // Units
        $units = [
            ['code' => 'KG', 'name' => 'Kilogram', 'symbol' => 'kg', 'category' => 'weight'],
            ['code' => 'G', 'name' => 'Gram', 'symbol' => 'g', 'category' => 'weight'],
            ['code' => 'CFUG', 'name' => 'Colony Forming Units per Gram', 'symbol' => 'CFU/g', 'category' => 'microbiology'],
            ['code' => 'MPNG', 'name' => 'Most Probable Number per Gram', 'symbol' => 'MPN/g', 'category' => 'microbiology'],
            ['code' => 'PPM', 'name' => 'Parts Per Million', 'symbol' => 'ppm', 'category' => 'chemical'],
            ['code' => 'PCT', 'name' => 'Percentage', 'symbol' => '%', 'category' => 'general'],
            ['code' => 'PH', 'name' => 'pH Units', 'symbol' => 'pH', 'category' => 'chemical'],
            ['code' => 'DEGC', 'name' => 'Degrees Celsius', 'symbol' => '°C', 'category' => 'physical'],
        ];
        foreach ($units as $u) {
            Unit::updateOrCreate(['code' => $u['code']], $u);
        }
        // Material Types
        $fish = MaterialType::updateOrCreate(['code' => 'FISH'], ['name' => 'Fish', 'description' => 'Marine & freshwater fish raw materials and fillets']);
        $shrimp = MaterialType::updateOrCreate(['code' => 'SHRIMP'], ['name' => 'Shrimp', 'description' => 'Raw and processed shrimp products']);
        $crab = MaterialType::updateOrCreate(['code' => 'CRAB'], ['name' => 'Crab', 'description' => 'Swimming crab and mud crab products']);

        // Products
        $products = [
            ['code' => 'PRD-F01', 'name' => 'Yellowfin Tuna Loin', 'material_type_id' => $fish->id, 'scientific_name' => 'Thunnus albacares'],
            ['code' => 'PRD-F02', 'name' => 'Pangasius Fillet', 'material_type_id' => $fish->id, 'scientific_name' => 'Pangasianodon hypophthalmus'],
            ['code' => 'PRD-S01', 'name' => 'Black Tiger Shrimp HLSO', 'material_type_id' => $shrimp->id, 'scientific_name' => 'Penaeus monodon'],
            ['code' => 'PRD-S02', 'name' => 'Vannamei Shrimp PDTO', 'material_type_id' => $shrimp->id, 'scientific_name' => 'Litopenaeus vannamei'],
            ['code' => 'PRD-C01', 'name' => 'Blue Swimming Crab Meat', 'material_type_id' => $crab->id, 'scientific_name' => 'Portunus pelagicus'],
        ];
        foreach ($products as $p) {
            Product::updateOrCreate(['code' => $p['code']], $p);
        }

        // Suppliers
        $suppliers = [
            ['code' => 'SUP-001', 'name' => 'PT Surya Alam Tunggal', 'contact_person' => 'Hendra Wijaya', 'phone' => '+62-31-5550101', 'email' => 'qa@suryaalam.co.id'],
            ['code' => 'SUP-002', 'name' => 'CV Mina Jaya Bahari', 'contact_person' => 'Siti Aminah', 'phone' => '+62-31-5550102', 'email' => 'supply@minajaya.co.id'],
            ['code' => 'SUP-003', 'name' => 'PT Indo Fishing', 'contact_person' => 'Rudi Hartono', 'phone' => '+62-31-5550103', 'email' => 'qc@indofishing.co.id'],
        ];
        foreach ($suppliers as $s) {
            Supplier::updateOrCreate(['code' => $s['code']], $s);
        }

        // Test Categories
        $micro = TestCategory::updateOrCreate(['code' => 'microbiology'], ['name' => 'Microbiology']);
        $chem = TestCategory::updateOrCreate(['code' => 'chemical'], ['name' => 'Chemical']);
        $phys = TestCategory::updateOrCreate(['code' => 'physical'], ['name' => 'Physical']);

        // Test Methods
        $mTpc = TestMethod::updateOrCreate(['code' => 'ISO-4833-1'], ['name' => 'Total Plate Count (Pour Plate)', 'standard_reference' => 'ISO 4833-1']);
        $mEcoli = TestMethod::updateOrCreate(['code' => 'ISO-16649-2'], ['name' => 'E. coli Enumeration', 'standard_reference' => 'ISO 16649-2']);
        $mSalm = TestMethod::updateOrCreate(['code' => 'ISO-6579-1'], ['name' => 'Salmonella Detection', 'standard_reference' => 'ISO 6579-1']);
        $mVibrio = TestMethod::updateOrCreate(['code' => 'ISO-21872-1'], ['name' => 'Vibrio spp. Detection', 'standard_reference' => 'ISO 21872-1']);
        $mStaph = TestMethod::updateOrCreate(['code' => 'ISO-6888-1'], ['name' => 'S. aureus Enumeration', 'standard_reference' => 'ISO 6888-1']);
        $mPh = TestMethod::updateOrCreate(['code' => 'AOAC-981.12'], ['name' => 'Potentiometric pH', 'standard_reference' => 'AOAC 981.12']);
        $mTvbn = TestMethod::updateOrCreate(['code' => 'CONWAY-TVBN'], ['name' => 'Conway Microdiffusion TVB-N', 'standard_reference' => 'SNI 2354.8']);
        $mHist = TestMethod::updateOrCreate(['code' => 'HPLC-HIST'], ['name' => 'HPLC Histamine', 'standard_reference' => 'AOAC 977.13']);
        $mTemp = TestMethod::updateOrCreate(['code' => 'THERM-PROBE'], ['name' => 'Calibrated Core Temperature', 'standard_reference' => 'Internal SOP-PHY-01']);

        // Test Parameters + Configurable Demonstration Specifications
        $parameters = [
            ['code' => 'TPC', 'test_category_id' => $micro->id, 'test_method_id' => $mTpc->id, 'name' => 'TPC', 'unit' => 'CFU/g', 'data_type' => 'numeric', 'cal' => true, 'max' => 500000, 'label' => '<= 5.0 x 10^5 CFU/g (Demo)'],
            ['code' => 'ECOLI', 'test_category_id' => $micro->id, 'test_method_id' => $mEcoli->id, 'name' => 'E. coli', 'unit' => 'MPN/g', 'data_type' => 'numeric', 'cal' => true, 'max' => 10, 'label' => '<= 10 MPN/g (Demo)'],
            ['code' => 'SALM', 'test_category_id' => $micro->id, 'test_method_id' => $mSalm->id, 'name' => 'Salmonella', 'unit' => '/25g', 'data_type' => 'qualitative', 'cal' => true, 'expected_text' => 'Negative', 'label' => 'Negative / 25g (Demo)'],
            ['code' => 'VIBRIO', 'test_category_id' => $micro->id, 'test_method_id' => $mVibrio->id, 'name' => 'Vibrio spp.', 'unit' => '/25g', 'data_type' => 'qualitative', 'cal' => true, 'expected_text' => 'Negative', 'label' => 'Negative / 25g (Demo)'],
            ['code' => 'SAUREUS', 'test_category_id' => $micro->id, 'test_method_id' => $mStaph->id, 'name' => 'Staphylococcus aureus', 'unit' => 'CFU/g', 'data_type' => 'numeric', 'cal' => true, 'max' => 100, 'label' => '<= 100 CFU/g (Demo)'],
            ['code' => 'PH', 'test_category_id' => $chem->id, 'test_method_id' => $mPh->id, 'name' => 'pH', 'unit' => 'pH', 'data_type' => 'numeric', 'cal' => true, 'min' => 6.0, 'max' => 7.2, 'label' => '6.0 - 7.2 pH (Demo)'],
            ['code' => 'TVBN', 'test_category_id' => $chem->id, 'test_method_id' => $mTvbn->id, 'name' => 'TVB-N', 'unit' => 'mgN/100g', 'data_type' => 'numeric', 'cal' => false, 'max' => 30, 'label' => '<= 30 mgN/100g (Demo)'],
            ['code' => 'HIST', 'test_category_id' => $chem->id, 'test_method_id' => $mHist->id, 'name' => 'Histamine', 'unit' => 'ppm', 'data_type' => 'numeric', 'cal' => true, 'max' => 50, 'label' => '<= 50 ppm (Demo)'],
            ['code' => 'MOIST', 'test_category_id' => $chem->id, 'test_method_id' => $mPh->id, 'name' => 'Moisture', 'unit' => '%', 'data_type' => 'numeric', 'cal' => false, 'max' => 82, 'label' => '<= 82% (Demo)'],
            ['code' => 'PROT', 'test_category_id' => $chem->id, 'test_method_id' => $mPh->id, 'name' => 'Protein', 'unit' => '%', 'data_type' => 'numeric', 'cal' => false, 'min' => 15, 'label' => '>= 15% (Demo)'],
            ['code' => 'FAT', 'test_category_id' => $chem->id, 'test_method_id' => $mPh->id, 'name' => 'Fat', 'unit' => '%', 'data_type' => 'numeric', 'cal' => false, 'max' => 5, 'label' => '<= 5% (Demo)'],
            ['code' => 'HEAVY_METAL', 'test_category_id' => $chem->id, 'test_method_id' => $mHist->id, 'name' => 'Heavy Metals', 'unit' => 'ppm', 'data_type' => 'numeric', 'cal' => true, 'max' => 0.5, 'label' => '<= 0.5 ppm (Demo)'],
            ['code' => 'TEMP', 'test_category_id' => $phys->id, 'test_method_id' => $mTemp->id, 'name' => 'Temperature', 'unit' => '°C', 'data_type' => 'numeric', 'cal' => true, 'min' => -22, 'max' => 4.4, 'label' => '<= 4.4 °C (Demo)'],
            ['code' => 'WEIGHT', 'test_category_id' => $phys->id, 'test_method_id' => $mTemp->id, 'name' => 'Weight', 'unit' => 'g', 'data_type' => 'numeric', 'cal' => true, 'min' => 450, 'label' => '>= 450 g (Demo)'],
            ['code' => 'SIZE', 'test_category_id' => $phys->id, 'test_method_id' => $mTemp->id, 'name' => 'Size', 'unit' => 'cm', 'data_type' => 'numeric', 'cal' => false, 'min' => 10, 'label' => '>= 10 cm (Demo)'],
            ['code' => 'COLOR', 'test_category_id' => $phys->id, 'test_method_id' => $mTemp->id, 'name' => 'Color', 'unit' => 'visual', 'data_type' => 'qualitative', 'cal' => false, 'expected_text' => 'Normal', 'label' => 'Normal / Bright (Demo)'],
            ['code' => 'TEXTURE', 'test_category_id' => $phys->id, 'test_method_id' => $mTemp->id, 'name' => 'Texture', 'unit' => 'visual', 'data_type' => 'qualitative', 'cal' => false, 'expected_text' => 'Firm', 'label' => 'Firm & Elastic (Demo)'],
            ['code' => 'PACKAGING', 'test_category_id' => $phys->id, 'test_method_id' => $mTemp->id, 'name' => 'Packaging Condition', 'unit' => 'visual', 'data_type' => 'qualitative', 'cal' => false, 'expected_text' => 'Intact', 'label' => 'Intact / Sealed (Demo)'],
            ['code' => 'GLAZING', 'test_category_id' => $phys->id, 'test_method_id' => $mTemp->id, 'name' => 'Glazing', 'unit' => '%', 'data_type' => 'numeric', 'cal' => false, 'min' => 8, 'max' => 12, 'label' => '8% - 12% (Demo)'],
        ];

        foreach ($parameters as $param) {
            $tp = TestParameter::updateOrCreate(
                ['code' => $param['code']],
                [
                    'test_category_id' => $param['test_category_id'],
                    'test_method_id' => $param['test_method_id'],
                    'name' => $param['name'],
                    'unit' => $param['unit'],
                    'data_type' => $param['data_type'],
                    'requires_calibrated_equipment' => $param['cal'],
                ]
            );

            Specification::updateOrCreate(
                ['test_parameter_id' => $tp->id, 'material_type_id' => null, 'product_id' => null, 'version' => 1],
                [
                    'min_value' => $param['min'] ?? null,
                    'max_value' => $param['max'] ?? null,
                    'expected_text' => $param['expected_text'] ?? null,
                    'standard_label' => $param['label'],
                    'effective_from' => '2025-01-01',
                    'source_reference' => 'Internal QA/QC Demo Spec v1',
                    'is_active' => true,
                ]
            );
        }

        // Equipment Categories & Equipment
        $eqAnalytic = EquipmentCategory::updateOrCreate(['code' => 'ANALYTICAL'], ['name' => 'Analytical Instruments']);
        $eqMicro = EquipmentCategory::updateOrCreate(['code' => 'MICRO'], ['name' => 'Microbiology Equipment']);

        Equipment::updateOrCreate(
            ['equipment_code' => 'EQP-PH-001'],
            [
                'equipment_category_id' => $eqAnalytic->id,
                'name' => 'Digital pH Meter Mettler Toledo',
                'manufacturer' => 'Mettler Toledo',
                'model' => 'SevenCompact S220',
                'serial_number' => 'MT-S220-88412',
                'location' => 'Chemistry Lab - Bench 1',
                'status' => 'available',
                'calibration_status' => 'valid',
                'last_calibration_date' => now()->subMonths(3)->toDateString(),
                'next_calibration_date' => now()->addMonths(9)->toDateString(),
                'purchase_date' => '2023-02-15',
            ]
        );

        Equipment::updateOrCreate(
            ['equipment_code' => 'EQP-INC-001'],
            [
                'equipment_category_id' => $eqMicro->id,
                'name' => 'Microbiology Incubator 37°C',
                'manufacturer' => 'Memmert',
                'model' => 'IN110',
                'serial_number' => 'MEM-IN110-44219',
                'location' => 'Microbiology Lab - Room A',
                'status' => 'available',
                'calibration_status' => 'due_soon',
                'last_calibration_date' => now()->subMonths(11)->toDateString(),
                'next_calibration_date' => now()->addDays(14)->toDateString(),
                'purchase_date' => '2022-08-10',
            ]
        );
    }
}
