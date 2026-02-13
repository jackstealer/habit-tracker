import { Controller, Get, Patch, Delete, Body, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Get current user profile
   * GET /api/v1/users/profile
   */
  @Get('profile')
  async getProfile(@CurrentUser('id') userId: string) {
    return this.usersService.findById(userId);
  }

  /**
   * Update current user profile
   * PATCH /api/v1/users/profile
   */
  @Patch('profile')
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(userId, updateUserDto);
  }

  /**
   * Deactivate current user account
   * DELETE /api/v1/users/profile
   */
  @Delete('profile')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivateAccount(@CurrentUser('id') userId: string) {
    return this.usersService.deactivate(userId);
  }

  /**
   * Get user statistics
   * GET /api/v1/users/stats
   */
  @Get('stats')
  async getStats(@CurrentUser('id') userId: string) {
    return this.usersService.getStats(userId);
  }
}
