<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Support\Facades\Hash;

class AuthService
{
    /**
     * Authenticate user and issue Sanctum personal access token.
     *
     * @throws AuthenticationException
     */
    public function login(string $email, string $password, ?string $ipAddress = null): array
    {
        $user = User::with('role.permissions')->where('email', $email)->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            throw new AuthenticationException('Invalid credentials.');
        }

        if (! $user->is_active) {
            throw new AuthenticationException('User account is inactive.');
        }

        $token = $user->createToken('lims-api-token')->plainTextToken;

        AuditLog::create([
            'user_id' => $user->id,
            'user_name' => $user->name,
            'user_role' => $user->role?->name ?? 'unknown',
            'module' => 'Auth',
            'action' => 'login',
            'auditable_type' => User::class,
            'auditable_id' => $user->id,
            'description' => "User {$user->email} authenticated via API.",
            'ip_address' => $ipAddress,
            'created_at' => now(),
        ]);

        return [
            'user' => $user,
            'token' => $token,
        ];
    }

    public function logout(User $user, ?string $ipAddress = null): void
    {
        $user->currentAccessToken()?->delete();

        AuditLog::create([
            'user_id' => $user->id,
            'user_name' => $user->name,
            'user_role' => $user->role?->name ?? 'unknown',
            'module' => 'Auth',
            'action' => 'logout',
            'auditable_type' => User::class,
            'auditable_id' => $user->id,
            'description' => "User {$user->email} logged out.",
            'ip_address' => $ipAddress,
            'created_at' => now(),
        ]);
    }
}
