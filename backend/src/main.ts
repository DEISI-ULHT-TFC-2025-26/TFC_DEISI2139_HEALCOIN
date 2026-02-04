import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Versionamento e Prefixo Global
  // As rotas passam a ser: /api/v1/donors, /api/v1/auth/login
  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, // Remove dados que não estão no DTO (segurança extra)
    forbidNonWhitelisted: true, // Dá erro se enviarem dados a mais
    transform: true, // Converte tipos automaticamente (ex: string '1' -> number 1)
  }));

  app.enableCors();

  await app.listen(process.env.PORT || 3000);
}
bootstrap();
