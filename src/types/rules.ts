import type { DecisionType } from '@/types/events';

export type LogicalOperator = 'AND' | 'OR' | 'NOT';

export interface ConditionLeafNode {
  kind: 'leaf';
  description: string;
  fact?: string;
  operator?: string;
  value?: string | number | boolean;
}

export interface ConditionGroupNode {
  kind: 'group';
  logical: LogicalOperator;
  label?: string;
  children: ConditionTreeNode[];
}

export type ConditionTreeNode = ConditionLeafNode | ConditionGroupNode;

export interface RulesetRule {
  id: string;
  priority?: number;
  enabled?: boolean;
  text?: string;
  rule_text?: string;
  description?: string;
  outcome?: DecisionType;
  decision?: DecisionType;
  reason_code?: string;
  freeze_action?: string;
  stop_behavior?: string;
  actions?: string[];
  condition_tree?: ConditionTreeNode;
  [key: string]: unknown;
}

export interface RulesetDocument {
  version: string;
  default_decision: DecisionType;
  rules: RulesetRule[];
  [key: string]: unknown;
}
