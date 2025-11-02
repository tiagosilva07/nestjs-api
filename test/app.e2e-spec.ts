import { Test } from "@nestjs/testing";
import { AppModule } from "../src/app.module";
import { ValidationPipe, INestApplication } from "@nestjs/common";
import { PrismaService } from "../src/prisma/prisma.service";
import * as pactum from "pactum";
import { AuthDto } from "src/auth/dto";
import { EditUserDto } from "src/user/dto";
import e from "express";
import { CreateBookmarkDto, EditBookmarkDto } from "src/bookmark/dto";

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }));
    await app.init();
    await app.listen(3333);

    prisma = app.get(PrismaService);
    await prisma.cleanDb();
    pactum.request.setBaseUrl('http://localhost:3333');
  });

  afterAll(() => {
    app.close();
  });

  describe('Auth Test', () => {
    const dto: AuthDto = {
      email: 'tiago@teste.com',
      password: '123',
    };

    describe('SignUp', () => {
      it('should throw if email is missing', () => {
        return pactum.spec()
          .post('/auth/signup')
          .withBody({
            password: dto.password,
          })
          .expectStatus(400);
      });

      it('should throw if password is missing', () => {
        return pactum.spec()
          .post('/auth/signup')
          .withBody({
            email: dto.email,
          })
          .expectStatus(400);
      });

      it('should throw if no body', () => {
        return pactum.spec()
          .post('/auth/signup')
          .expectStatus(400);
      });

      it('should signup', () => {
        return pactum.spec()
          .post('/auth/signup')
          .withBody(dto)
          .expectStatus(201);
      });
    });

    describe('SignIn', () => {
      it('should throw if email is missing', () => {
        return pactum.spec()
          .post('/auth/signin')
          .withBody({
            password: dto.password,
          })
          .expectStatus(400);
      });

      it('should throw if password is missing', () => {
        return pactum.spec()
          .post('/auth/signin')
          .withBody({
            email: dto.email,
          })
          .expectStatus(400);
      });

      it('should throw if no body', () => {
        return pactum.spec()
          .post('/auth/signin')
          .expectStatus(400);
      });

      it('should signin', () => {
        return pactum.spec()
          .post('/auth/signin')
          .withBody(dto)
          .expectStatus(200)
          .stores('userAccessToken', 'access_token');
      });
    });
  });

  describe('User Test', () => {
    describe('Get Me', () => {
      it('should get current user', () => {
        return pactum.spec()
          .get('/users/me')
          .withHeaders({ Authorization: 'Bearer $S{userAccessToken}' })
          .expectStatus(200);
      });
    });
    describe('Edit User', () => {
      const dto: EditUserDto = {
        firstName: 'Tiago',
        lastName: 'Silva',
      };

      it('should edit current user', () => {
        return pactum.spec()
          .patch('/users/edit')
          .withHeaders({ Authorization: 'Bearer $S{userAccessToken}' })
          .withBody(dto)
          .expectStatus(200);
      });
    });
  });

  describe('Bookmarks Test', () => {
    const createDto: CreateBookmarkDto = {
      title: 'First Bookmark',
      link: 'https://www.example.com',
    };

    const updateDto: EditBookmarkDto = {
      title: 'Updated Bookmark',
      link: 'https://www.updatedexample.com',
    };

    describe('Get empty Bookmarks', () => {
      it('should get bookmarks', () => {
        return pactum.spec()
          .get('/bookmarks/')
          .withHeaders({ Authorization: 'Bearer $S{userAccessToken}' })
          .expectStatus(200)
          .expectJsonLength(0);
      });
    });

    describe('Create Bookmark', () => {
      it('should create bookmark', () => {
        return pactum.spec()
          .post('/bookmarks')
          .withHeaders({ Authorization: 'Bearer $S{userAccessToken}' })
          .withBody(createDto)
          .expectStatus(201)
          .stores('bookmarkId', 'id');
      });
    });

    describe('Get Bookmark by Id', () => {
      it('should get bookmark by id', () => {
        return pactum.spec()
          .get('/bookmarks/{id}')
          .withPathParams('id', '$S{bookmarkId}')
          .withHeaders({ Authorization: 'Bearer $S{userAccessToken}' })
          .expectStatus(200)
          .expectJsonLike({
            id: '$S{bookmarkId}',
            title: createDto.title,
            link: createDto.link,
          });
      });
    });

    describe('Edit Bookmark by Id', () => {
      it('should update bookmark by id', () => {
        return pactum.spec()
          .patch('/bookmarks/{id}')
          .withPathParams('id', '$S{bookmarkId}')
          .withBody(updateDto)
          .withHeaders({ Authorization: 'Bearer $S{userAccessToken}' })
          .expectStatus(200)
          .expectJsonLike({
            id: '$S{bookmarkId}',
            title: updateDto.title,
            link: updateDto.link,
          });
      });
    });
    describe('Delete Bookmark by Id', () => {
      it('should delete bookmark', () => {
        return pactum.spec()
          .delete('/bookmarks/{id}')
          .withPathParams('id', '$S{bookmarkId}')
          .withHeaders({ Authorization: 'Bearer $S{userAccessToken}' })
          .expectStatus(204);
      });
    });
  });
});