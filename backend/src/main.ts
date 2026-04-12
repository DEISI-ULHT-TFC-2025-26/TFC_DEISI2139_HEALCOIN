import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { GlobalExceptionFilter } from './shared/filters/global-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global API prefix - all routes will be prefixed with /api/v1
  // Example: /api/v1/donors, /api/v1/auth/login
  app.setGlobalPrefix('api/v1');

  // Global validation pipe configuration
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties that don't have decorators in the DTO
      forbidNonWhitelisted: true, // Throw error if unknown properties are sent
      transform: true, // Auto-transform payloads to DTO instances
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  const allowedOrigins = [process.env.FRONTEND_URL ?? 'http://localhost:8080'];

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  await app.listen(process.env.PORT || 3000);
}
void bootstrap();
