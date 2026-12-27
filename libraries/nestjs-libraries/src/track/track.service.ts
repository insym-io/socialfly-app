import { Injectable } from '@nestjs/common';
import { Request, Response } from 'express';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { PixelEvent } from '@gitroom/nestjs-libraries/track/pixel.provider.interface';

// SocialFLy tracks nobody: no visitor cookie, nothing sent to an ad platform
@Injectable()
export class TrackService {
  identify(req: Request, res: Response, body: Record<string, any>) {
    return {
      uniqueId: makeId(10),
      identifiers: {} as Record<string, string | undefined>,
    };
  }

  async track(event: PixelEvent) {}
}
