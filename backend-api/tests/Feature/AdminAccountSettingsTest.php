<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAccountSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_update_name_and_email(): void
    {
        $user = User::factory()->create([
            'name' => 'Admin Lama',
            'email' => 'old@example.com',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/profile', [
            'name' => 'Admin Baru',
            'email' => 'new@example.com',
        ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Admin Baru')
            ->assertJsonPath('user.email', 'new@example.com');

        $this->assertDatabaseHas('users', [
            'id' => $user->getKey(),
            'name' => 'Admin Baru',
            'email' => 'new@example.com',
        ]);
    }

    public function test_admin_cannot_change_email_to_one_already_in_use(): void
    {
        $admin = User::factory()->create();
        $otherUser = User::factory()->create(['email' => 'taken@example.com']);
        Sanctum::actingAs($admin);

        $this->putJson('/api/profile', [
            'name' => $admin->name,
            'email' => $otherUser->email,
        ])->assertUnprocessable()->assertJsonValidationErrors('email');

        $this->assertDatabaseHas('users', [
            'id' => $admin->getKey(),
            'email' => $admin->email,
        ]);
    }

    public function test_admin_must_provide_the_current_password_before_changing_it(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('Current-pass123'),
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/change-password', [
            'current_password' => 'incorrect-password',
            'password' => 'New-pass123',
            'password_confirmation' => 'New-pass123',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->assertTrue(Hash::check('Current-pass123', $user->fresh()->password));

        $this->putJson('/api/change-password', [
            'current_password' => 'Current-pass123',
            'password' => 'New-pass123',
            'password_confirmation' => 'New-pass123',
        ])
            ->assertOk()
            ->assertJsonPath('message', 'Kata sandi berhasil diubah.');

        $this->assertTrue(Hash::check('New-pass123', $user->fresh()->password));
    }
}
