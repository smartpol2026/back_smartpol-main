import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Readable } from 'node:stream';
import request from 'supertest';
import { QueryFailedError } from 'typeorm';
import { ELECTION_RESULT_UNIQUE } from '../../database/entities/election-result.entity';
import { PermissionGuard } from '../../permissions/permission.guard';
import { PermissionsService } from '../../permissions/permissions.service';
import { ElectionDayController } from './election-day.controller';
import { ElectionDayService } from './election-day.service';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZsAAAAASUVORK5CYII=',
  'base64',
);
const key = { campaignId: 2, candidateId: 3, votingBoothId: 4, tableNumber: 5 };
const relativePath = 'election-day/new-result.png';
const url = '/election-day/results';
const row = {
  id: 123,
  candidateId: 3,
  candidateName: 'Candidata',
  votingBoothId: 4,
  votingBoothName: 'Puesto',
  tableNumber: 5,
  votes: 0,
  evidenceUrl: `${url}/123/evidence`,
};
const listUrl = `${url}?campaignId=2`;
const reportsUrl = '/election-day/campaigns/2/reports';
const reportEvidenceUrl = '/election-day/my-table/reports/7/evidence';
const e14Report = {
  id: 7,
  campaignId: 2,
  tableNumber: 5,
  isE14: true,
  votingBooth: { id: 4, name: 'Puesto' },
  createdByUser: { id: 20, email: 'testigo@example.com' },
  evidencePath: relativePath,
  evidenceMimeType: 'image/png',
  evidenceSizeBytes: png.length,
};

describe('Election results', () => {
  let app: INestApplication;
  let roleId: number;
  const campaign = { find: jest.fn(), existsBy: jest.fn() };
  const membership = { find: jest.fn(), existsBy: jest.fn() };
  const reports = { createQueryBuilder: jest.fn(), findOne: jest.fn() };
  const reportQuery = {
    leftJoinAndSelect: jest.fn(),
    where: jest.fn(),
    andWhere: jest.fn(),
    orderBy: jest.fn(),
    addOrderBy: jest.fn(),
    skip: jest.fn(),
    take: jest.fn(),
    getManyAndCount: jest.fn(),
  };
  const assignment = { existsBy: jest.fn() };
  const candidate = { findOne: jest.fn() };
  const booth = { findOne: jest.fn() };
  const result = {
    existsBy: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOneBy: jest.fn(),
  };
  const storage = {
    saveEvidenceFile: jest.fn(),
    removeEvidenceFile: jest.fn(),
    openEvidenceStream: jest.fn(),
  };
  const permissions = { hasPermission: jest.fn() };

  beforeAll(async () => {
    const deps = [
      assignment,
      reports,
      {},
      membership,
      {},
      booth,
      campaign,
      {},
      storage,
      {},
      candidate,
      result,
    ] as unknown as ConstructorParameters<typeof ElectionDayService>;
    const module = await Test.createTestingModule({
      controllers: [ElectionDayController],
      providers: [
        {
          provide: ElectionDayService,
          useValue: new ElectionDayService(...deps),
        },
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalGuards(
      {
        canActivate(context) {
          context.switchToHttp().getRequest().user = {
            id: 8,
            roleId,
            organizationId: 9,
          };
          return true;
        },
      },
      new PermissionGuard(
        new Reflector(),
        permissions as unknown as PermissionsService,
      ),
    );
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => app?.close());

  beforeEach(() => {
    jest.resetAllMocks();
    roleId = 5;
    for (const step of Object.values(reportQuery)) {
      step.mockReturnValue(reportQuery);
    }
    reports.createQueryBuilder.mockReturnValue(reportQuery);
    reports.findOne.mockResolvedValue(e14Report);
    reportQuery.getManyAndCount.mockResolvedValue([[e14Report], 3]);
    permissions.hasPermission.mockResolvedValue(true);
    campaign.find.mockResolvedValue([{ id: 2, name: 'Campaña' }]);
    campaign.existsBy.mockResolvedValue(true);
    booth.findOne.mockResolvedValue({ id: 4, name: 'Puesto', mesas: 6 });
    candidate.findOne.mockResolvedValue({ id: 3, name: 'Candidata' });
    assignment.existsBy.mockResolvedValue(true);
    result.existsBy.mockResolvedValue(false);
    result.save.mockResolvedValue({ id: 123 });
    result.findAndCount.mockResolvedValue([
      [
        {
          ...key,
          id: 123,
          votes: 0,
          candidate: { name: 'Candidata' },
          votingBooth: { name: 'Puesto' },
        },
      ],
      3,
    ]);
    result.findOneBy.mockResolvedValue({
      campaignId: 2,
      evidencePath: relativePath,
      evidenceMimeType: 'image/png',
      evidenceSizeBytes: png.length,
    });
    storage.openEvidenceStream.mockResolvedValue(Readable.from([png]));
    storage.saveEvidenceFile.mockResolvedValue({
      relativePath,
      originalName: 'result.png',
      mimeType: 'image/png',
      sizeBytes: png.length,
    });
  });

  function submit(votes = '0') {
    return request(app.getHttpServer())
      .post(url)
      .field('campaignId', '2')
      .field('candidateId', '3')
      .field('votingBoothId', '4')
      .field('tableNumber', '5')
      .field('votes', votes);
  }

  function withImage(votes?: string) {
    return submit(votes).attach('evidence', png, 'result.png');
  }

  it('lets a digitador list E-14s with filtered pagination and no campaign assignment', async () => {
    permissions.hasPermission.mockImplementation(
      async (_id, permission) => permission === 'election-results:create',
    );
    const response = await request(app.getHttpServer())
      .get(`${reportsUrl}?isE14=true&page=2&limit=1`)
      .expect(200);
    expect(response.body).toMatchObject({
      data: [
        {
          id: 7,
          isE14: true,
          votingBooth: { name: 'Puesto' },
          tableNumber: 5,
          createdByUser: { email: 'testigo@example.com' },
          evidenceUrl: reportEvidenceUrl,
        },
      ],
      page: 2,
      limit: 1,
      total: 3,
      pages: 3,
    });
    expect(campaign.existsBy).toHaveBeenCalledWith({
      id: 2,
      organizationId: 9,
      status: true,
    });
    expect(membership.find).not.toHaveBeenCalled();
    expect(reportQuery.andWhere).toHaveBeenCalledWith('report.isE14 = :isE14', {
      isE14: true,
    });
    expect(reportQuery.andWhere.mock.invocationCallOrder[0]).toBeLessThan(
      reportQuery.skip.mock.invocationCallOrder[0],
    );
  });

  it('never lists non-E-14 reports for a digitador and rejects invalid flags', async () => {
    await request(app.getHttpServer())
      .get(`${reportsUrl}?isE14=foo`)
      .expect(400);
    await request(app.getHttpServer())
      .get(`${reportsUrl}?isE14=false`)
      .expect(403);
    expect(reports.createQueryBuilder).not.toHaveBeenCalled();
    await request(app.getHttpServer()).get(reportsUrl).expect(200);
    expect(reportQuery.andWhere).toHaveBeenCalledWith('report.isE14 = :isE14', {
      isE14: true,
    });
  });

  it('authorizes E-14 downloads with the results permission alone', async () => {
    permissions.hasPermission.mockImplementation(
      async (_id, permission) => permission === 'election-results:create',
    );
    const response = await request(app.getHttpServer())
      .get(reportEvidenceUrl)
      .expect(200)
      .expect('Content-Type', 'image/png');
    expect(response.body).toEqual(png);
    expect(membership.find).not.toHaveBeenCalled();
  });

  it('rejects unauthorized campaigns and skips opening non-E-14 evidence', async () => {
    campaign.existsBy.mockResolvedValue(false);
    await request(app.getHttpServer())
      .get(`${reportsUrl}?isE14=true`)
      .expect(403);
    await request(app.getHttpServer()).get(reportEvidenceUrl).expect(403);
    campaign.existsBy.mockResolvedValue(true);
    reports.findOne.mockResolvedValue({ ...e14Report, isE14: false });
    await request(app.getHttpServer()).get(reportEvidenceUrl).expect(403);
    expect(reports.createQueryBuilder).not.toHaveBeenCalled();
    expect(storage.openEvidenceStream).not.toHaveBeenCalled();
  });

  it('keeps assignment-based access and explicit false filters for other roles', async () => {
    roleId = 7;
    membership.find.mockResolvedValue([{ campaignId: 2 }]);
    reports.findOne.mockResolvedValue({ ...e14Report, isE14: false });
    await request(app.getHttpServer())
      .get(`${reportsUrl}?isE14=false`)
      .expect(200);
    await request(app.getHttpServer()).get(reportEvidenceUrl).expect(200);
    expect(reportQuery.andWhere).toHaveBeenCalledWith('report.isE14 = :isE14', {
      isE14: false,
    });
    expect(campaign.existsBy).not.toHaveBeenCalled();
  });

  it('lists only active campaigns for the authenticated organization', async () => {
    await request(app.getHttpServer())
      .get(`${url}/campaigns`)
      .expect(200, [{ id: 2, name: 'Campaña' }]);
    expect(campaign.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: 9, status: true },
        select: { id: true, name: true },
      }),
    );
  });

  it('requires the dedicated permission on all result endpoints', async () => {
    permissions.hasPermission.mockResolvedValue(false);
    await request(app.getHttpServer()).get(`${url}/campaigns`).expect(403);
    await request(app.getHttpServer()).get(listUrl).expect(403);
    await request(app.getHttpServer()).get(row.evidenceUrl).expect(403);
    await withImage().expect(403);
    expect(permissions.hasPermission).toHaveBeenCalledWith(
      8,
      'election-results:create',
      5,
    );
    expect(campaign.find).not.toHaveBeenCalled();
    expect(storage.saveEvidenceFile).not.toHaveBeenCalled();
  });

  it('accepts zero votes with a PNG and returns the full row', async () => {
    await withImage().expect(201, row);
    expect(result.save).toHaveBeenCalledWith(
      expect.objectContaining({
        ...key,
        votes: 0,
        evidencePath: relativePath,
        createdByUserId: 8,
      }),
    );
  });

  it('lists rows for the selected campaign with stable pagination', async () => {
    await request(app.getHttpServer())
      .get(`${listUrl}&page=2&limit=1`)
      .expect(200, {
        data: [row],
        total: 3,
        page: 2,
        limit: 1,
        pages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      });
    expect(result.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { campaignId: 2 },
        skip: 1,
        take: 1,
        order: { id: 'DESC' },
      }),
    );
  });

  it('requires campaignId and rejects listing another organization’s results', async () => {
    await request(app.getHttpServer()).get(url).expect(400);
    campaign.existsBy.mockResolvedValue(false);
    await request(app.getHttpServer()).get(listUrl).expect(403);
    expect(result.findAndCount).not.toHaveBeenCalled();
  });

  it('streams the image only after checking campaign access', async () => {
    const response = await request(app.getHttpServer())
      .get(row.evidenceUrl)
      .expect(200)
      .expect('Content-Type', 'image/png')
      .expect('Cache-Control', 'private, no-store');
    expect(response.body).toEqual(png);
    expect(storage.openEvidenceStream).toHaveBeenCalledWith(relativePath);
  });

  it('does not open evidence from an unauthorized campaign', async () => {
    campaign.existsBy.mockResolvedValue(false);
    await request(app.getHttpServer()).get(row.evidenceUrl).expect(404);
    expect(storage.openEvidenceStream).not.toHaveBeenCalled();
  });

  it('lets a director with only read permission list and open assigned results', async () => {
    roleId = 7;
    permissions.hasPermission.mockImplementation(
      async (_id, permission) => permission === 'election-results:read',
    );
    membership.existsBy.mockResolvedValue(true);

    await request(app.getHttpServer()).get(listUrl).expect(200);
    await request(app.getHttpServer()).get(row.evidenceUrl).expect(200);
    expect(membership.existsBy.mock.calls).toEqual([
      [{ userId: 8, campaignId: 2 }],
      [{ userId: 8, campaignId: 2 }],
    ]);
    await withImage().expect(403);
    expect(result.save).not.toHaveBeenCalled();
  });

  it('denies a director access to non-assigned campaigns within the organization', async () => {
    roleId = 7;
    membership.existsBy.mockResolvedValue(false);

    await request(app.getHttpServer()).get(listUrl).expect(403);
    await request(app.getHttpServer()).get(row.evidenceUrl).expect(404);
    expect(result.findAndCount).not.toHaveBeenCalled();
    expect(storage.openEvidenceStream).not.toHaveBeenCalled();
  });

  it('does not let a director register results even with a custom create grant', async () => {
    roleId = 7;
    membership.existsBy.mockResolvedValue(true);

    await withImage().expect(403);
    expect(storage.saveEvidenceFile).not.toHaveBeenCalled();
  });

  it('rejects missing evidence and content pretending to be an image', async () => {
    await submit().expect(400);
    await submit()
      .attach('evidence', Buffer.from('not a PNG'), 'fake.png')
      .expect(400);
    expect(storage.saveEvidenceFile).not.toHaveBeenCalled();
  });

  it.each(['', '-1', '1.5', '2147483648'])(
    'rejects invalid votes: %s',
    async (votes) => {
      await withImage(votes).expect(400);
      expect(storage.saveEvidenceFile).not.toHaveBeenCalled();
    },
  );

  it('rejects a campaign that is inactive or outside the organization', async () => {
    campaign.existsBy.mockResolvedValue(false);
    await withImage().expect(403);
    expect(campaign.existsBy).toHaveBeenCalledWith({
      id: 2,
      organizationId: 9,
      status: true,
    });
    expect(storage.saveEvidenceFile).not.toHaveBeenCalled();
  });

  it('rejects a candidate outside the campaign', async () => {
    candidate.findOne.mockResolvedValue(null);
    await withImage().expect(422);
    expect(candidate.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 3, campaignId: 2 } }),
    );
    expect(storage.saveEvidenceFile).not.toHaveBeenCalled();
  });

  it('rejects a table without a witness assignment in the campaign', async () => {
    assignment.existsBy.mockResolvedValue(false);
    await withImage().expect(422);
    expect(assignment.existsBy).toHaveBeenCalledWith({
      campaignId: 2,
      votingBoothId: 4,
      tableNumber: 5,
    });
    expect(storage.saveEvidenceFile).not.toHaveBeenCalled();
  });

  it('rejects a duplicate without writing or deleting evidence', async () => {
    result.existsBy.mockResolvedValue(true);
    await withImage().expect(409);
    expect(result.existsBy).toHaveBeenCalledWith(key);
    expect(storage.saveEvidenceFile).not.toHaveBeenCalled();
    expect(storage.removeEvidenceFile).not.toHaveBeenCalled();
  });

  it('removes only the new evidence if a concurrent insert wins', async () => {
    result.save.mockRejectedValue(
      new QueryFailedError('INSERT', [], {
        code: '23505',
        constraint: ELECTION_RESULT_UNIQUE,
      }),
    );
    await withImage().expect(409);
    expect(storage.removeEvidenceFile).toHaveBeenCalledTimes(1);
    expect(storage.removeEvidenceFile).toHaveBeenCalledWith(relativePath);
  });
});
