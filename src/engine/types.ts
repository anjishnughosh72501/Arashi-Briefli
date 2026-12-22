export type Status = 'confirmed' | 'unclear' | 'missing';

export type Category =
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'responsibility'
  | 'vague_term'
  | 'decision';

export type DecisionKey =
  | 'pages'
  | 'features'
  | 'content_owner'
  | 'visual_references'
  | 'deadline'
  | 'budget'
  | 'platform'
  | 'hosting_domain'
  | 'revisions'
  | 'approvers'
  | 'definition_of_done'
  | 'support';

export interface Evidence {
  doc: 'request' | 'reply';
  start: number;
  end: number;
  text: string;
}

export interface Item {
  id: string;
  category: Category;
  status: Status;
  title: string;
  detail: string;
  evidence: Evidence | null;
  reason?: string;
  decisionKey?: DecisionKey;
  priority?: 1 | 2 | 3;
  source: 'rules' | 'ai' | 'user' | 'reply';
}

export interface Question {
  id: string;
  itemId: string;
  priority: 1 | 2 | 3;
  text: string;
  resolved?: boolean;
}

export interface Analysis {
  original: string;
  items: Item[];
  questions: Question[];
  createdAt: string;
}
