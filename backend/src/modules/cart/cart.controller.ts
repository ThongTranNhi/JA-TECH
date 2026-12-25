import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/auth.constants';
import { CartService } from './cart.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart-item-input.dto';
import { CartResponseDto } from './dto/cart-response.dto';

/** Authenticated user's own shopping cart endpoints. */
@ApiTags('cart')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  /** Returns the caller's cart with live DB pricing and availability (does not create a cart row). */
  @Get()
  @ApiOperation({ summary: 'Get current user cart' })
  @ApiOkResponse({ type: CartResponseDto, description: 'Current cart snapshot' })
  getCart(@CurrentUser() user: AuthenticatedUser): Promise<CartResponseDto> {
    return this.cartService.getCartByOwner(user.userId);
  }

  /** Adds a product line (201) or merges quantity into an existing line (200). */
  @Post('items')
  @ApiOperation({ summary: 'Add or merge item in cart (201 created, 200 merged)' })
  @ApiCreatedResponse({ type: CartResponseDto, description: 'Line created in cart' })
  @ApiOkResponse({ type: CartResponseDto, description: 'Quantity merged into existing line' })
  async addItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AddCartItemDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CartResponseDto> {
    const result = await this.cartService.addItem(user.userId, dto);
    res.status(result.created ? HttpStatus.CREATED : HttpStatus.OK);
    return result.cart;
  }

  /** Replaces the absolute quantity for an existing line in the caller's cart. */
  @Patch('items/:productId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set absolute quantity for a cart item' })
  @ApiParam({ name: 'productId', description: 'Product ID (BIGINT UNSIGNED decimal string)', example: '1' })
  @ApiOkResponse({ type: CartResponseDto, description: 'Updated cart snapshot' })
  updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId') productId: string,
    @Body() dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    return this.cartService.updateItem(user.userId, productId, dto);
  }

  /** Removes a line from the caller's cart (idempotent 204 empty body). */
  @Delete('items/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove item from cart (idempotent)' })
  @ApiParam({ name: 'productId', description: 'Product ID (BIGINT UNSIGNED decimal string)', example: '1' })
  @ApiNoContentResponse({ description: 'Item removed or already absent' })
  async removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId') productId: string,
  ): Promise<void> {
    await this.cartService.removeItem(user.userId, productId);
  }

  /** Clears all lines from the caller's cart (idempotent 204 empty body). */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Clear all items in cart (idempotent)' })
  @ApiNoContentResponse({ description: 'Cart cleared or already empty' })
  async clearCart(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.cartService.clearCart(user.userId);
  }
}
