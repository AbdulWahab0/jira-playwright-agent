import axios from 'axios';
import * as dotenv from 'dotenv';

dotenv.config();

const JIRA_BASE_URL = process.env.JIRA_BASE_URL!;
const JIRA_EMAIL = process.env.JIRA_EMAIL!;
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN!;

const auth = Buffer.from(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`).toString('base64');

const client = axios.create({
  baseURL: `${JIRA_BASE_URL.replace(/\/$/, '')}/rest/api/3`,
  headers: {
    Authorization: `Basic ${auth}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// ─── ADF helpers ──────────────────────────────────────────────────────────────

function extractTextFromAdf(node: any): string {
  if (!node) return '';

  if (node.type === 'text') return node.text ?? '';

  if (Array.isArray(node.content)) {
    return node.content
      .map((child: any) => extractTextFromAdf(child))
      .join(node.type === 'paragraph' ? '\n' : '');
  }

  return '';
}

function appendParagraphToAdf(doc: any, text: string): any {
  const newParagraph = {
    type: 'paragraph',
    content: [{ type: 'text', text }],
  };

  if (!doc || doc.type !== 'doc') {
    return {
      type: 'doc',
      version: 1,
      content: [newParagraph],
    };
  }

  return {
    ...doc,
    content: [...(doc.content ?? []), newParagraph],
  };
}

// ─── Exported functions ────────────────────────────────────────────────────────

export async function getTodoTasks(projectKey: string) {
  const jql = `project = "${projectKey}" AND status = "To Do" ORDER BY created DESC`;
  console.log(`[Jira] Fetching "To Do" issues for project: ${projectKey}`);

  try {
    const response = await client.post('/search/jql', {
      jql,
      fields: ['summary', 'description', 'labels', 'status'],
      maxResults: 100,
    });

    const issues = response.data.issues as any[];
    console.log(`[Jira] Found ${issues.length} issue(s) with status "To Do"`);
    return issues.map((issue) => ({
      key: issue.key,
      summary: issue.fields.summary,
      description: issue.fields.description,
      labels: issue.fields.labels,
      status: issue.fields.status?.name,
    }));
  } catch (err: any) {
    console.error(`[Jira] Failed to fetch issues: ${err.message}`);
    throw err;
  }
}

export async function getTaskDescription(issueKey: string): Promise<string> {
  console.log(`[Jira] Fetching description for issue: ${issueKey}`);

  try {
    const response = await client.get(`/issue/${issueKey}`, {
      params: { fields: 'description' },
    });

    const adf = response.data.fields.description;
    if (!adf) {
      console.log(`[Jira] No description found for ${issueKey}`);
      return '';
    }

    const text = extractTextFromAdf(adf).trim();
    console.log(`[Jira] Extracted description (${text.length} chars)`);
    return text;
  } catch (err: any) {
    console.error(`[Jira] Failed to fetch issue ${issueKey}: ${err.message}`);
    throw err;
  }
}

export async function moveTask(issueKey: string, transitionName: string): Promise<void> {
  console.log(`[Jira] Fetching transitions for issue: ${issueKey}`);

  try {
    const transResponse = await client.get(`/issue/${issueKey}/transitions`);
    const transitions: { id: string; name: string }[] = transResponse.data.transitions;

    const match = transitions.find(
      (t) => t.name.toLowerCase() === transitionName.toLowerCase()
    );

    if (!match) {
      const available = transitions.map((t) => t.name).join(', ');
      throw new Error(
        `Transition "${transitionName}" not found. Available: ${available}`
      );
    }

    console.log(`[Jira] Transitioning ${issueKey} → "${match.name}" (id: ${match.id})`);
    await client.post(`/issue/${issueKey}/transitions`, {
      transition: { id: match.id },
    });

    console.log(`[Jira] ${issueKey} successfully moved to "${match.name}"`);
  } catch (err: any) {
    console.error(`[Jira] Failed to transition ${issueKey}: ${err.message}`);
    throw err;
  }
}

export async function updateDescription(issueKey: string, appendText: string): Promise<void> {
  console.log(`[Jira] Fetching current description for issue: ${issueKey}`);

  try {
    const response = await client.get(`/issue/${issueKey}`, {
      params: { fields: 'description' },
    });

    const currentAdf = response.data.fields.description;
    const updatedAdf = appendParagraphToAdf(currentAdf, appendText);

    console.log(`[Jira] Appending text to ${issueKey}: "${appendText}"`);
    await client.put(`/issue/${issueKey}`, {
      fields: { description: updatedAdf },
    });

    console.log(`[Jira] Description updated for ${issueKey}`);
  } catch (err: any) {
    console.error(`[Jira] Failed to update description for ${issueKey}: ${err.message}`);
    throw err;
  }
}
