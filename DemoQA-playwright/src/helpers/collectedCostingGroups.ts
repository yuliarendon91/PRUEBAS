import fs from 'fs';
import path from 'path';

const DATA_PATH = path.join(process.cwd(), 'src', 'data', 'collected-costing-groups.data.json');

export type CollectedAcceptanceData = {
  costingGroups?: string[];
  location?: string;
  [key: string]: any;
};

export function getCollectedAcceptanceData(): CollectedAcceptanceData {
  try {
    if (!fs.existsSync(DATA_PATH)) return {};
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    return JSON.parse(raw || '{}');
  } catch (e) {
    return {};
  }
}

export function saveCollectedAcceptanceData(data: CollectedAcceptanceData): void {
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    // ignore write errors here; consumers will handle missing file
  }
}

// Backwards-compatible aliases
export const getCollectedCostingGroups = getCollectedAcceptanceData;
export const saveCollectedCostingGroups = saveCollectedAcceptanceData;
