<?php

namespace Database\Seeders;

use App\Models\MaterialType;
use App\Models\Permission;
use App\Models\Role;
use App\Models\TestCategory;
use App\Models\TestMethod;
use App\Models\TestParameter;
use App\Models\Unit;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class QualityStandardAndMasterUpgradeSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        // 1. Material Types (+ Octopus)
        MaterialType::updateOrCreate(
            ['code' => 'OCTOPUS'],
            [
                'name' => 'Octopus',
                'description' => 'Raw and cooked octopus / cephalopod products',
                'is_active' => true,
            ]
        );

        // 2. Units (+ ons, lbs, mg/kg)
        $newUnits = [
            ['code' => 'ONS', 'name' => 'Ounce (Ons)', 'symbol' => 'ons', 'category' => 'weight', 'is_active' => true],
            ['code' => 'LBS', 'name' => 'Pound (lbs)', 'symbol' => 'lbs', 'category' => 'weight', 'is_active' => true],
            ['code' => 'MGKG', 'name' => 'Milligram per Kilogram', 'symbol' => 'mg/kg', 'category' => 'chemical', 'is_active' => true],
        ];
        foreach ($newUnits as $unit) {
            Unit::updateOrCreate(['code' => $unit['code']], $unit);
        }

        // 3. Product Groups (Quality Standard A/B/C)
        $productGroups = [
            ['code' => 'RM-SCOM', 'name' => 'RM Scombridae', 'description' => 'Raw Material Scombridae (Tuna, Swordfish)'],
            ['code' => 'RM-PEL', 'name' => 'RM Pelagic', 'description' => 'Raw Material Pelagic (Salmon)'],
            ['code' => 'EP-SCOM', 'name' => 'EP Scombridae', 'description' => 'End Product Scombridae (Raw & Cooked Tuna, Swordfish)'],
            ['code' => 'EP-CEPH', 'name' => 'EP Cephalopods', 'description' => 'End Product Cephalopods (Cooked Octopus)'],
            ['code' => 'EP-AQUA', 'name' => 'EP Aquaculture', 'description' => 'End Product Aquaculture (Cooked Shrimp)'],
        ];
        foreach ($productGroups as $group) {
            DB::table('product_groups')->updateOrInsert(
                ['code' => $group['code']],
                [
                    'name' => $group['name'],
                    'description' => $group['description'],
                    'is_active' => true,
                    'updated_at' => $now,
                    'created_at' => $now,
                ]
            );
        }

        // 4. Test Methods (+ FDA BAM & ELISA)
        $newMethods = [
            ['code' => 'FDA-BAM-CH3', 'name' => 'FDA BAM Chapter 3 (Aerobic Plate Count)', 'standard_reference' => 'FDA BAM Chapter 3'],
            ['code' => 'FDA-BAM-CH4', 'name' => 'FDA BAM Chapter 4 (Coliform & E. coli)', 'standard_reference' => 'FDA BAM Chapter 4'],
            ['code' => 'FDA-BAM-CH5', 'name' => 'FDA BAM Chapter 5 (Salmonella)', 'standard_reference' => 'FDA BAM Chapter 5'],
            ['code' => 'FDA-BAM-CH9', 'name' => 'FDA BAM Chapter 9 (Vibrio)', 'standard_reference' => 'FDA BAM Chapter 9'],
            ['code' => 'FDA-BAM-CH10', 'name' => 'FDA BAM Chapter 10 (Listeria monocytogenes)', 'standard_reference' => 'FDA BAM Chapter 10'],
            ['code' => 'FDA-BAM-CH12', 'name' => 'FDA BAM Chapter 12 (Staphylococcus aureus)', 'standard_reference' => 'FDA BAM Chapter 12'],
            ['code' => 'ELISA', 'name' => 'Enzyme-Linked Immunosorbent Assay (ELISA)', 'standard_reference' => 'ELISA'],
        ];
        $methods = [];
        foreach ($newMethods as $method) {
            $methods[$method['code']] = TestMethod::updateOrCreate(
                ['code' => $method['code']],
                array_merge($method, ['is_active' => true])
            );
        }

        // 5. Test Parameters (+ Quality Standard individual parameters)
        $micro = TestCategory::where('code', 'microbiology')->first();
        $chem = TestCategory::where('code', 'chemical')->first();

        if ($micro && $chem) {
            $newParameters = [
                ['code' => 'COLIFORM', 'test_category_id' => $micro->id, 'test_method_id' => $methods['FDA-BAM-CH4']->id, 'name' => 'Coliform', 'unit' => 'MPN/g', 'data_type' => 'numeric'],
                ['code' => 'VIBRIO_CHOL', 'test_category_id' => $micro->id, 'test_method_id' => $methods['FDA-BAM-CH9']->id, 'name' => 'Vibrio cholerae', 'unit' => '/25g', 'data_type' => 'qualitative'],
                ['code' => 'VIBRIO_PARA', 'test_category_id' => $micro->id, 'test_method_id' => $methods['FDA-BAM-CH9']->id, 'name' => 'Vibrio parahaemolyticus', 'unit' => 'MPN/g', 'data_type' => 'numeric'],
                ['code' => 'LISTERIA', 'test_category_id' => $micro->id, 'test_method_id' => $methods['FDA-BAM-CH10']->id, 'name' => 'Listeria monocytogenes', 'unit' => '/25g', 'data_type' => 'qualitative'],
                ['code' => 'CD', 'test_category_id' => $chem->id, 'test_method_id' => null, 'name' => 'Cadmium (Cd)', 'unit' => 'mg/kg', 'data_type' => 'numeric'],
                ['code' => 'PB', 'test_category_id' => $chem->id, 'test_method_id' => null, 'name' => 'Lead (Pb)', 'unit' => 'mg/kg', 'data_type' => 'numeric'],
                ['code' => 'HG', 'test_category_id' => $chem->id, 'test_method_id' => null, 'name' => 'Mercury (Hg)', 'unit' => 'mg/kg', 'data_type' => 'numeric'],
                ['code' => 'DNA', 'test_category_id' => $chem->id, 'test_method_id' => null, 'name' => 'DNA Species Identification', 'unit' => 'species', 'data_type' => 'qualitative'],
                ['code' => 'SULFIT', 'test_category_id' => $chem->id, 'test_method_id' => null, 'name' => 'Sulfit', 'unit' => 'ppm', 'data_type' => 'numeric'],
            ];

            foreach ($newParameters as $param) {
                TestParameter::updateOrCreate(
                    ['code' => $param['code']],
                    array_merge($param, [
                        'requires_calibrated_equipment' => false,
                        'is_active' => true,
                    ])
                );
            }
        }

        // 6. QC Frequency Rules
        $frequencyRules = [
            [
                'code' => 'FREQ-INCOMING-SUPPLIER',
                'event_type' => 'INCOMING',
                'per_supplier' => true,
                'per_product_type' => false,
                'per_product_size' => false,
                'description' => 'Every incoming, every supplier',
            ],
            [
                'code' => 'FREQ-PROD-TYPE-SIZE',
                'event_type' => 'PRODUCTION_DATE',
                'per_supplier' => false,
                'per_product_type' => true,
                'per_product_size' => true,
                'description' => 'Every production date, every type, every size',
            ],
            [
                'code' => 'FREQ-CONTAINER',
                'event_type' => 'CONTAINER',
                'per_supplier' => false,
                'per_product_type' => false,
                'per_product_size' => false,
                'description' => 'Every container',
            ],
            [
                'code' => 'FREQ-PROD-DATE',
                'event_type' => 'PRODUCTION_DATE',
                'per_supplier' => false,
                'per_product_type' => false,
                'per_product_size' => false,
                'description' => 'Every production date',
            ],
        ];
        foreach ($frequencyRules as $rule) {
            DB::table('qc_frequency_rules')->updateOrInsert(
                ['code' => $rule['code']],
                array_merge($rule, [
                    'is_active' => true,
                    'updated_at' => $now,
                    'created_at' => $now,
                ])
            );
        }

        // 7. QC Sampling Plans
        $samplingPlans = [
            [
                'code' => 'SMP-IOM-FDA-15',
                'sample_count' => 15,
                'quantity_type' => 'EXACT',
                'reference_standard' => 'IOM FDA',
                'quantity_description' => '15 sample (IOM FDA)',
            ],
            [
                'code' => 'SMP-HACCP-FDA-18',
                'sample_count' => 18,
                'quantity_type' => 'EXACT',
                'reference_standard' => 'Seafood HACCP FDA',
                'quantity_description' => '18 sample (Seafood HACCP FDA)',
            ],
            [
                'code' => 'SMP-MILITARY-5',
                'sample_count' => 5,
                'quantity_type' => 'CONDITIONAL',
                'reference_standard' => 'Military standard',
                'quantity_description' => '5 sample or based on military standard',
            ],
            [
                'code' => 'SMP-MIN-1',
                'sample_count' => 1,
                'quantity_type' => 'MINIMUM',
                'reference_standard' => null,
                'quantity_description' => 'Minimal 1 sample',
            ],
        ];
        foreach ($samplingPlans as $plan) {
            DB::table('qc_sampling_plans')->updateOrInsert(
                ['code' => $plan['code']],
                array_merge($plan, [
                    'is_active' => true,
                    'updated_at' => $now,
                    'created_at' => $now,
                ])
            );
        }

        // 8. Additional Permissions for new features (Calendar & External Result Override)
        $newPermissions = [
            ['name' => 'schedules.view', 'display_name' => 'View Testing Schedules', 'module' => 'Testing'],
            ['name' => 'schedules.manage', 'display_name' => 'Manage Testing Schedules', 'module' => 'Testing'],
            ['name' => 'testing.modify_external', 'display_name' => 'Modify External Reported Result', 'module' => 'Testing'],
        ];
        $permMap = [];
        foreach ($newPermissions as $perm) {
            $permMap[$perm['name']] = Permission::updateOrCreate(['name' => $perm['name']], $perm)->id;
        }

        $roleGrants = [
            Role::ANALYST => ['schedules.view'],
            Role::SUPERVISOR => ['schedules.view', 'schedules.manage'],
            Role::MANAGER => ['schedules.view', 'schedules.manage', 'testing.modify_external'],
            Role::ADMIN => ['schedules.view', 'schedules.manage'],
        ];
        foreach ($roleGrants as $roleName => $permNames) {
            $role = Role::where('name', $roleName)->first();
            if ($role) {
                $ids = array_map(fn (string $p) => $permMap[$p], $permNames);
                $role->permissions()->syncWithoutDetaching($ids);
            }
        }
    }
}
