<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'signature_path')) {
                $table->string('signature_path', 500)->nullable()->after('is_active');
            }

            if (! Schema::hasColumn('users', 'email_notifications_enabled')) {
                $table->boolean('email_notifications_enabled')->default(true)->after('signature_path');
            }
        });

        Schema::table('result_approvals', function (Blueprint $table) {
            if (! Schema::hasColumn('result_approvals', 'signature_path')) {
                $table->string('signature_path', 500)->nullable()->after('reviewed_at');
            }

            if (! Schema::hasColumn('result_approvals', 'signer_name')) {
                $table->string('signer_name', 120)->nullable()->after('signature_path');
            }
        });

        Schema::table('laboratory_reports', function (Blueprint $table) {
            if (! Schema::hasColumn('laboratory_reports', 'lab_type')) {
                $table->string('lab_type', 20)->default('internal')->after('version'); // internal, external, combined
            }

            if (! Schema::hasColumn('laboratory_reports', 'audience')) {
                $table->string('audience', 20)->default('internal')->after('lab_type'); // internal, external
            }

            if (! Schema::hasColumn('laboratory_reports', 'supervisor_signature_path')) {
                $table->string('supervisor_signature_path', 500)->nullable()->after('published_at');
            }

            if (! Schema::hasColumn('laboratory_reports', 'manager_signature_path')) {
                $table->string('manager_signature_path', 500)->nullable()->after('supervisor_signature_path');
            }

            $table->index('lab_type', 'lab_reports_lab_type_idx');
            $table->index('audience', 'lab_reports_audience_idx');
        });
    }

    public function down(): void
    {
        Schema::table('laboratory_reports', function (Blueprint $table) {
            $table->dropIndex('lab_reports_lab_type_idx');
            $table->dropIndex('lab_reports_audience_idx');

            $table->dropColumn([
                'lab_type',
                'audience',
                'supervisor_signature_path',
                'manager_signature_path',
            ]);
        });

        Schema::table('result_approvals', function (Blueprint $table) {
            $table->dropColumn(['signature_path', 'signer_name']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['signature_path', 'email_notifications_enabled']);
        });
    }
};
