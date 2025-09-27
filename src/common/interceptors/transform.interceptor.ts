/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable } from '@nestjs/common';
import { NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { map } from 'rxjs/operators';
import { plainToInstance } from 'class-transformer';
import { Reflector } from '@nestjs/core';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  constructor(private reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const handler = context.getHandler();
    const apiResponse = this.reflector.get('swagger/apiResponse', handler);

    return next.handle().pipe(
      map((data) => {
        if (apiResponse && apiResponse['200'].type) {
          const responseType = apiResponse['200'].type;

          if (data && data.data && Array.isArray(data.data)) {
            const itemType = Reflect.getMetadata(
              'swagger/apiModelProperties',
              responseType.prototype,
              'data',
            );
            if (
              itemType &&
              itemType.type &&
              Array.isArray(itemType.type) &&
              itemType.type[0]
            ) {
              const actualItemType = itemType.type[0];
              data.data = data.data.map((item) =>
                plainToInstance(actualItemType, item, {
                  excludeExtraneousValues: true,
                }),
              );
            }
          } else {
            data = plainToInstance(responseType, data, {
              excludeExtraneousValues: true,
            });
          }
        }

        return data;
      }),
    );
  }
}
