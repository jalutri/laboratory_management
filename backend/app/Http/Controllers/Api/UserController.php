<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function __construct(private AuditLogService $auditLogService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('manage-users');

        $users = User::with('role')
            ->when($request->filled('role'), fn ($q) => $q->whereHas('role', fn ($rq) => $rq->where('name', $request->string('role'))))
            ->latest('id')
            ->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Users retrieved.',
            'data' => UserResource::collection($users->items()),
            'meta' => [
                'currentPage' => $users->currentPage(),
                'lastPage' => $users->lastPage(),
                'perPage' => $users->perPage(),
                'total' => $users->total(),
            ],
        ]);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        Gate::authorize('manage-users');

        $data = $request->validated();
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'employee_code' => $data['employee_code'] ?? null,
            'role_id' => $data['role_id'],
            'department' => $data['department'],
            'is_active' => $data['is_active'] ?? true,
            'password' => Hash::make($data['password']),
        ]);

        $this->auditLogService->record(
            $request->user(),
            'Users',
            'create_user',
            "Created user {$user->email}.",
            $user
        );

        return response()->json([
            'success' => true,
            'message' => 'User created successfully.',
            'data' => new UserResource($user->load('role')),
        ], 201);
    }

    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        Gate::authorize('manage-users');

        $previous = $user->only(['name', 'email', 'role_id', 'department', 'is_active']);
        $user->update($request->validated());

        $this->auditLogService->record(
            $request->user(),
            'Users',
            'update_user',
            "Updated user {$user->email}.",
            $user,
            $previous,
            $user->fresh()->only(['name', 'email', 'role_id', 'department', 'is_active'])
        );

        return response()->json([
            'success' => true,
            'message' => 'User updated successfully.',
            'data' => new UserResource($user->fresh('role')),
        ]);
    }

    public function roles(): JsonResponse
    {
        Gate::authorize('manage-roles');

        return response()->json([
            'success' => true,
            'message' => 'Roles retrieved.',
            'data' => Role::with('permissions')->get(),
        ]);
    }

    public function updateRolePermissions(Request $request, Role $role): JsonResponse
    {
        Gate::authorize('manage-roles');

        $validated = $request->validate([
            'permissionIds' => ['sometimes', 'array'],
            'permissionIds.*' => ['integer', 'exists:permissions,id'],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', 'exists:permissions,name'],
        ]);

        $previous = $role->permissions()->pluck('name')->values()->all();

        if (array_key_exists('permissions', $validated)) {
            $ids = Permission::whereIn('name', $validated['permissions'])->pluck('id')->all();
        } else {
            $ids = $validated['permissionIds'] ?? [];
        }

        $role->permissions()->sync($ids);
        $updated = $role->fresh('permissions');

        $this->auditLogService->record(
            $request->user(),
            'Roles',
            'update_role_permissions',
            "Updated permissions for role {$role->name}.",
            $role,
            ['permissions' => $previous],
            ['permissions' => $updated->permissions->pluck('name')->values()->all()]
        );

        return response()->json([
            'success' => true,
            'message' => 'Role permissions updated.',
            'data' => $updated,
        ]);
    }

    public function permissions(): JsonResponse
    {
        Gate::authorize('manage-roles');

        return response()->json([
            'success' => true,
            'message' => 'Permissions retrieved.',
            'data' => Permission::orderBy('module')->get(),
        ]);
    }
}
