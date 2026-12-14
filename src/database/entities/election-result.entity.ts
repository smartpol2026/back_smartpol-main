import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Candidate } from './candidate.entity';
import { VotingBooth } from './voting-booth.entity';

export const ELECTION_RESULT_UNIQUE = 'uq_election_result_candidate_table';

@Entity('election_results')
@Unique(ELECTION_RESULT_UNIQUE, [
  'campaignId',
  'candidateId',
  'votingBoothId',
  'tableNumber',
])
export class ElectionResult {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  campaignId: number;

  @Column()
  candidateId: number;

  @ManyToOne(() => Candidate, { nullable: false })
  @JoinColumn({ name: 'candidateId' })
  candidate: Candidate;

  @Column()
  votingBoothId: number;

  @ManyToOne(() => VotingBooth, { nullable: false })
  @JoinColumn({ name: 'votingBoothId' })
  votingBooth: VotingBooth;

  @Column()
  tableNumber: number;

  @Column()
  votes: number;

  @Column({ type: 'text' })
  evidencePath: string;

  @Column({ type: 'text' })
  evidenceOriginalName: string;

  @Column({ type: 'text' })
  evidenceMimeType: string;

  @Column()
  evidenceSizeBytes: number;

  @Column()
  createdByUserId: number;

  @CreateDateColumn()
  createdAt: Date;
}
