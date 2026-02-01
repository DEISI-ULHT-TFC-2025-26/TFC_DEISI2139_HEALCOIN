import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Activate validation logic for all endpoints
  app.useGlobalPipes(new ValidationPipe());

  // Enable CORS (Cross-Origin Resource Sharing) for Frontend access
  app.enableCors();

  await app.listen(process.env.PORT || 3000);
}
bootstrap();
