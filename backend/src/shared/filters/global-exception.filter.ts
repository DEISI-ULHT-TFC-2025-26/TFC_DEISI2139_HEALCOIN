import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse = isHttpException
      ? exception.getResponse()
      : undefined;

    const responseBody =
      typeof exceptionResponse === 'object' && exceptionResponse !== null
        ? (exceptionResponse as Record<string, unknown>)
        : {};

    const rawMessage =
      responseBody.message ??
      (typeof exceptionResponse === 'string' ? exceptionResponse : undefined) ??
      (isHttpException ? exception.message : 'Internal server error');

    const code = this.resolveCode(statusCode, responseBody);
    const error = this.resolveErrorLabel(statusCode, responseBody);

    response.status(statusCode).json({
      statusCode,
      code,
      message: rawMessage,
      error,
      path: request.originalUrl || request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private resolveCode(
    statusCode: number,
    responseBody: Record<string, unknown>,
  ): string {
    const explicitCode = responseBody.code;
    if (typeof explicitCode === 'string' && explicitCode.trim().length > 0) {
      return explicitCode;
    }

    const errorLabel = responseBody.error;
    if (typeof errorLabel === 'string' && errorLabel.trim().length > 0) {
      return this.toConstantCase(errorLabel);
    }

    const statusLabel = HttpStatus[statusCode] ?? 'INTERNAL_SERVER_ERROR';
    return this.toConstantCase(statusLabel);
  }

  private resolveErrorLabel(
    statusCode: number,
    responseBody: Record<string, unknown>,
  ): string {
    const explicitError = responseBody.error;
    if (typeof explicitError === 'string' && explicitError.trim().length > 0) {
      return explicitError;
    }

    const statusLabel = HttpStatus[statusCode] ?? 'Internal Server Error';
    return this.toTitleCase(statusLabel.toString());
  }

  private toConstantCase(value: string): string {
    return value
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toUpperCase();
  }

  private toTitleCase(value: string): string {
    return value
      .toLowerCase()
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
}
