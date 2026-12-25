import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

interface RawActiveUserRow {
  user_id: string;
  is_active: number | boolean;
  deleted_at: Date | null;
}

/** Data access layer managing hashed refresh tokens and atomic rotation inside transactions. */
@Injectable()
export class RefreshTokensRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Persists a new hashed refresh token for a user. */
  async createToken(input: {
    userId: bigint;
    tokenHash: string;
    expiresAt: Date;
    userAgent: string | null;
    ipAddress: string | null;
  }): Promise<void> {
    await this.prisma.$executeRaw`
      INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address, created_at, updated_at)
      VALUES (
        CAST(CAST(${input.userId.toString()} AS CHAR) AS UNSIGNED),
        ${input.tokenHash},
        ${input.expiresAt},
        ${input.userAgent},
        ${input.ipAddress},
        NOW(3),
        NOW(3)
      )
    `;
  }

  /**
   * Atomically revokes the presented refresh token hash (only if active & unexpired)
   * and inserts a replacement hashed token in the SAME database transaction.
   * Under concurrent requests with the same token, InnoDB row locking guarantees
   * at most ONE request gets `affected === 1` and succeeds.
   */
  async rotateTokenAtomic(input: {
    oldTokenHash: string;
    newTokenHash: string;
    newExpiresAt: Date;
    userAgent: string | null;
    ipAddress: string | null;
  }): Promise<string | null> {
    return this.prisma.$transaction(async (tx) => {
      const revoked = await tx.$executeRaw`
        UPDATE refresh_tokens
        SET revoked_at = NOW(3), updated_at = NOW(3)
        WHERE token_hash = ${input.oldTokenHash}
          AND revoked_at IS NULL
          AND expires_at > NOW(3)
      `;
      if (revoked !== 1) {
        return null;
      }

      const owners = await tx.$queryRaw<RawActiveUserRow[]>`
        SELECT CAST(u.id AS CHAR) AS user_id, u.is_active, u.deleted_at
        FROM refresh_tokens rt
        INNER JOIN users u ON u.id = rt.user_id
        WHERE rt.token_hash = ${input.oldTokenHash}
        LIMIT 1
      `;
      const owner = owners[0];
      if (!owner || !owner.is_active || owner.deleted_at !== null) {
        // Keep the old token revoked for locked/deleted accounts while issuing no replacement.
        return null;
      }

      await tx.$executeRaw`
        INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address, created_at, updated_at)
        VALUES (
          CAST(CAST(${owner.user_id} AS CHAR) AS UNSIGNED),
          ${input.newTokenHash},
          ${input.newExpiresAt},
          ${input.userAgent},
          ${input.ipAddress},
          NOW(3),
          NOW(3)
        )
      `;

      return owner.user_id;
    });
  }

  /** Revokes a refresh token hash if it exists and is not yet revoked. */
  async revokeByHash(tokenHash: string): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE refresh_tokens
      SET revoked_at = NOW(3), updated_at = NOW(3)
      WHERE token_hash = ${tokenHash} AND revoked_at IS NULL
    `;
  }
}
