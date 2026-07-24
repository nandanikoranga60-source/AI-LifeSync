import type { CookieOptions, Request, Response } from 'express';
import { UnauthorizedError } from '../../../core/errors';
import { ok, created } from '../utils/http-response';
import type { RegisterUser } from '../../../application/auth/use-cases/RegisterUser';
import type { LoginUser } from '../../../application/auth/use-cases/LoginUser';
import type { RefreshSession } from '../../../application/auth/use-cases/RefreshSession';
import type { LogoutUser } from '../../../application/auth/use-cases/LogoutUser';
import type { GetCurrentUser } from '../../../application/auth/use-cases/GetCurrentUser';
import type { RequestPasswordReset } from '../../../application/auth/use-cases/RequestPasswordReset';
import type { ResetPassword } from '../../../application/auth/use-cases/ResetPassword';
import type { AuthResult } from '../../../application/auth/dto/auth.dto';

export const REFRESH_COOKIE = 'ls_refresh';

export interface AuthControllerDeps {
  registerUser: RegisterUser;
  loginUser: LoginUser;
  refreshSession: RefreshSession;
  logoutUser: LogoutUser;
  getCurrentUser: GetCurrentUser;
  requestPasswordReset: RequestPasswordReset;
  resetPassword: ResetPassword;
  cookieSecure: boolean;
  cookieSameSite: 'lax' | 'strict' | 'none';
}

export class AuthController {
  constructor(private readonly deps: AuthControllerDeps) {}

  private refreshCookieOptions(expiresAt: Date): CookieOptions {
    return {
      httpOnly: true,
      secure: this.deps.cookieSecure,
      sameSite: this.deps.cookieSameSite,
      path: '/api/auth',
      expires: expiresAt,
    };
  }

  /** Set the refresh cookie and return the client-facing session payload. */
  private sendSession(res: Response, result: AuthResult, status: 200 | 201): Response {
    res.cookie(
      REFRESH_COOKIE,
      result.refreshToken,
      this.refreshCookieOptions(result.refreshTokenExpiresAt),
    );
    const body = {
      user: result.user,
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
    };
    return status === 201 ? created(res, body) : ok(res, body);
  }

  register = async (req: Request, res: Response): Promise<void> => {
    const result = await this.deps.registerUser.execute(req.body);
    this.sendSession(res, result, 201);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.deps.loginUser.execute(req.body);
    this.sendSession(res, result, 200);
  };

  refresh = async (req: Request, res: Response): Promise<void> => {
    const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    const result = await this.deps.refreshSession.execute(token);
    this.sendSession(res, result, 200);
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    await this.deps.logoutUser.execute(token);
    res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
    ok(res, { success: true });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new UnauthorizedError('Authentication required');
    const user = await this.deps.getCurrentUser.execute(req.auth.userId);
    ok(res, { user });
  };

  forgotPassword = async (req: Request, res: Response): Promise<void> => {
    const result = await this.deps.requestPasswordReset.execute(req.body);
    ok(res, {
      message: 'If an account exists for that email, a reset link has been sent.',
      ...(result.devToken ? { devToken: result.devToken } : {}),
    });
  };

  resetPassword = async (req: Request, res: Response): Promise<void> => {
    await this.deps.resetPassword.execute(req.body);
    ok(res, { message: 'Your password has been reset. You can now sign in.' });
  };
}
