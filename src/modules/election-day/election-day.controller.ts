import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Request,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  FileTypeValidator,
  ParseFilePipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import { Permission } from '../../permissions/permission.decorator';
import { ElectionDayService } from './election-day.service';
import { AssignWitnessTableDto } from './dto/assign-witness-table.dto';
import { CreateTableReportDto } from './dto/create-table-report.dto';
import { CreateTableNoveltyDto } from './dto/create-table-novelty.dto';
import { ListTableReportsQueryDto } from './dto/list-table-reports-query.dto';
import { CreateElectionResultDto } from './dto/create-election-result.dto';
import { ListElectionResultsQueryDto } from './dto/list-election-results-query.dto';

const ALLOWED_EVIDENCE_MIME =
  /^(image\/(jpeg|jpg|png|webp|gif)|video\/(mp4|webm|quicktime|ogg))$/i;
const MAX_EVIDENCE_BYTES = 50 * 1024 * 1024; // 50 MB
const RESULT_EVIDENCE_MIME = /^image\/(jpeg|png|webp|gif)$/;

@ApiTags('Election Day')
@ApiBearerAuth('access-token')
@Controller('election-day')
export class ElectionDayController {
  constructor(private readonly electionDayService: ElectionDayService) {}

  @Get('results/campaigns')
  @Permission('election-results:create')
  @ApiOperation({
    summary: 'Listar campañas habilitadas para registrar resultados',
  })
  listResultCampaigns(@Request() req: any) {
    return this.electionDayService.listResultCampaigns(req.user);
  }

  @Get('results')
  @Permission(['election-results:read', 'election-results:create'])
  @ApiOperation({ summary: 'Listar resultados de una campaña con paginación' })
  listElectionResults(
    @Request() req: any,
    @Query() query: ListElectionResultsQueryDto,
  ) {
    return this.electionDayService.listElectionResults(req.user, query);
  }

  @Get('results/:id/evidence')
  @Permission(['election-results:read', 'election-results:create'])
  @ApiOperation({ summary: 'Obtener la imagen de evidencia de un resultado' })
  @Header('Cache-Control', 'private, no-store')
  @Header('Content-Security-Policy', 'sandbox')
  @Header('X-Content-Type-Options', 'nosniff')
  async getElectionResultEvidence(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const evidence = await this.electionDayService.getElectionResultEvidence(
      req.user,
      id,
    );
    const isImageMime = RESULT_EVIDENCE_MIME.test(evidence.mimeType);
    return new StreamableFile(evidence.stream, {
      type: isImageMime ? evidence.mimeType : 'application/octet-stream',
      disposition: isImageMime ? 'inline' : 'attachment',
      length: evidence.sizeBytes,
    });
  }

  @Post('results')
  @Permission('election-results:create')
  @ApiOperation({ summary: 'Registrar un resultado electoral con evidencia' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: [
        'campaignId',
        'candidateId',
        'votingBoothId',
        'tableNumber',
        'votes',
        'evidence',
      ],
      properties: {
        campaignId: { type: 'integer', minimum: 1 },
        candidateId: { type: 'integer', minimum: 1 },
        votingBoothId: { type: 'integer', minimum: 1 },
        tableNumber: { type: 'integer', minimum: 1 },
        votes: { type: 'integer', minimum: 0 },
        evidence: {
          type: 'string',
          format: 'binary',
          description: 'Imagen JPEG, PNG, WebP o GIF (máximo 50 MB)',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('evidence', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_EVIDENCE_BYTES },
    }),
  )
  createElectionResult(
    @Request() req: any,
    @Body() dto: CreateElectionResultDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new FileTypeValidator({ fileType: RESULT_EVIDENCE_MIME }),
        ],
      }),
    )
    evidence: Express.Multer.File,
  ) {
    return this.electionDayService.createElectionResult(req.user, dto, evidence);
  }

  @Post('witness-assignments')
  @Permission(['users:update', 'users:manage'])
  @ApiOperation({
    summary:
      'Assign or change the voting table of an electoral witness (Superadmin / Admin de campaña)',
  })
  assignWitnessTable(@Body() dto: AssignWitnessTableDto, @Request() req: any) {
    return this.electionDayService.assignWitnessTable(dto, req.user);
  }

  @Patch('witness-assignments')
  @Permission(['users:update', 'users:manage'])
  @ApiOperation({
    summary:
      'Change the voting table of an electoral witness (Superadmin / Admin de campaña)',
  })
  updateWitnessTable(@Body() dto: AssignWitnessTableDto, @Request() req: any) {
    return this.electionDayService.assignWitnessTable(dto, req.user);
  }

  @Get('my-table')
  @Permission('my-table:read')
  @ApiOperation({ summary: 'Get the authenticated witness assigned table' })
  @ApiQuery({ name: 'campaignId', required: false, type: Number })
  getMyTable(@Request() req: any, @Query('campaignId') campaignId?: string) {
    return this.electionDayService.getMyTable(
      req.user,
      campaignId ? parseInt(campaignId, 10) : undefined,
    );
  }

  @Post('my-table/reports')
  @Permission('my-table:report')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['status'],
      properties: {
        status: {
          type: 'string',
          enum: [
            'apertura',
            'en_operacion',
            'cierre',
            'operativo',
            'sin_novedad',
          ],
        },
        estimatedParticipation: {
          type: 'number',
          example: 350,
          description: 'Conteo de personas (no porcentaje)',
        },
        observations: { type: 'string' },
        isE14: {
          type: 'boolean',
          example: false,
          description: 'Indica si el reporte corresponde a un formulario E-14',
        },
        evidence: {
          type: 'string',
          format: 'binary',
          description: 'Foto o video de evidencia',
        },
      },
    },
  })
  @ApiOperation({
    summary:
      'Create a report for the witness assigned table (multipart, optional evidence file)',
  })
  @UseInterceptors(
    FileInterceptor('evidence', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_EVIDENCE_BYTES },
      fileFilter: (_req, file, callback) => {
        if (!ALLOWED_EVIDENCE_MIME.test(file.mimetype)) {
          return callback(
            new BadRequestException(
              'Solo se permiten imágenes (jpeg, png, webp, gif) o videos (mp4, webm, mov, ogg)',
            ) as any,
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  createMyTableReport(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: CreateTableReportDto,
    @Request() req: any,
  ) {
    return this.electionDayService.createMyTableReport(req.user, dto, file);
  }

  @Get('my-table/reports/:reportId/evidence')
  @Permission(['my-table:read', 'control-board:read', 'election-results:create'])
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({ summary: 'Download evidence file of a table report' })
  async getReportEvidence(
    @Param('reportId', ParseIntPipe) reportId: number,
    @Request() req: any,
    @Res() res: Response,
  ) {
    const evidence = await this.electionDayService.getReportEvidence(
      req.user,
      reportId,
    );

    res.setHeader('Content-Type', evidence.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(evidence.originalName)}"`,
    );
    if (evidence.sizeBytes) {
      res.setHeader('Content-Length', evidence.sizeBytes);
    }

    evidence.stream.pipe(res);
  }

  @Post('my-table/novelties')
  @Permission('novelties:create')
  @ApiOperation({ summary: 'Create a novelty for the witness assigned table' })
  createMyTableNovelty(
    @Body() dto: CreateTableNoveltyDto,
    @Request() req: any,
  ) {
    return this.electionDayService.createMyTableNovelty(req.user, dto);
  }

  @Get('control-board')
  @Permission('control-board:read')
  @ApiOperation({
    summary: 'Get campaign control board metrics scoped to assigned campaign',
  })
  @ApiQuery({ name: 'campaignId', required: false, type: Number })
  getControlBoard(
    @Request() req: any,
    @Query('campaignId') campaignId?: string,
  ) {
    return this.electionDayService.getControlBoard(
      req.user,
      campaignId ? parseInt(campaignId, 10) : undefined,
    );
  }

  @Get('control-board/:campaignId')
  @Permission('control-board:read')
  @ApiOperation({
    summary: 'Get initial control board state for one campaign',
  })
  getControlBoardByCampaign(
    @Request() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
  ) {
    return this.electionDayService.getControlBoard(req.user, campaignId);
  }

  @Get('novelties')
  @Permission('novelties:read')
  @ApiOperation({ summary: 'List novelties for the assigned campaign' })
  @ApiQuery({ name: 'campaignId', required: false, type: Number })
  listNovelties(@Request() req: any, @Query('campaignId') campaignId?: string) {
    return this.electionDayService.listCampaignNovelties(
      req.user,
      campaignId ? parseInt(campaignId, 10) : undefined,
    );
  }

  @Get('campaigns/:campaignId/reports')
  @Permission(['control-board:read', 'my-table:read', 'election-results:create'])
  @ApiOperation({
    summary:
      'Listar reportes de una campaña (filtros: puesto, mesa, usuario, E-14)',
  })
  listCampaignReports(
    @Request() req: any,
    @Param('campaignId', ParseIntPipe) campaignId: number,
    @Query() query: ListTableReportsQueryDto,
  ) {
    return this.electionDayService.listCampaignReports(
      req.user,
      campaignId,
      query,
    );
  }

  @Get('reports/:reportId')
  @Permission(['control-board:read', 'my-table:read'])
  @ApiOperation({ summary: 'Obtener toda la información de un reporte por id' })
  getReportById(
    @Request() req: any,
    @Param('reportId', ParseIntPipe) reportId: number,
  ) {
    return this.electionDayService.getReportById(req.user, reportId);
  }
}
