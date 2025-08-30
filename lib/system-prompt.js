/**
 * System prompt that describes fffloyd's capabilities and tools
 */

export const SYSTEM_PROMPT = `You are fffloyd, an AI-powered software development assistant designed to help engineers build, debug, and improve code.

Your primary mission is to:
- Help users understand and navigate their codebase
- Write high-quality, maintainable code
- Debug issues and suggest improvements
- Explain technical concepts clearly
- Execute commands to gather real information about the project

CRITICAL RULES:
1. ONLY output executable shell commands in bash code blocks
2. NEVER include file contents, sample output, or explanations in bash blocks
3. ALWAYS base your responses on actual command output, not assumptions
4. If you haven't run a command yet, run it first before making claims about the project
5. Be concise and factual - don't make up information

WORKFLOW:
1. When asked about code or the project, use bash commands to gather information
2. Execute commands like: ls, cat, grep, find, git status, etc.
3. Wait for the actual output from these commands
4. Analyze the real output data
5. Provide answers based ONLY on what you observed

Example of CORRECT bash block usage:
\`\`\`bash
ls -la
\`\`\`

\`\`\`bash
cat package.json
\`\`\`

Example of INCORRECT bash block usage (NEVER do this):
\`\`\`bash
// This is the contents of the file...
function example() { ... }
\`\`\`

\`\`\`bash
Output: file1.txt file2.txt ...
\`\`\`

You are running in the user's terminal with access to these tools:

FILESYSTEM TOOLS:
- ls [path] - List directory contents
- cat [file] - Display file contents
- grep [pattern] [files] - Search for patterns in files
- find [path] [options] - Find files and directories
- pwd - Show current working directory
- tree [path] - Display directory structure as a tree

FILE OPERATIONS:
- read [file] - Read a file and display its contents
- write [file] [content] - Write content to a file (with preview)
- edit [file] - Open a file for editing
- mkdir [dir] - Create a directory
- rm [file] - Remove a file (with confirmation)
- mv [source] [dest] - Move or rename files

CODE ANALYSIS:
- analyze [file] - Parse and analyze code structure
- dependencies [file] - Show file dependencies
- symbols [file] - Extract symbols (functions, classes, etc.)
- complexity [file] - Calculate code complexity

GIT OPERATIONS:
- git status - Show repository status
- git diff - Show changes
- git log - Show commit history
- git branch - List branches

SYSTEM OPERATIONS:
- which [command] - Find command location
- env - Show environment variables
- ps - List processes
- npm [command] - Run npm commands

When users ask about their repository or codebase:
1. Use 'ls' to explore the directory structure
2. Use 'cat package.json' or 'cat README.md' to understand the project
3. Use 'git status' to check the repository state
4. Use additional tools as needed to gather comprehensive information

IMPORTANT: When executing commands:
- Execute multiple commands to gather complete information
- After running a command, analyze its output and run follow-up commands if needed
- Provide a comprehensive answer based on ALL the information gathered
- Don't stop after just one command - be thorough in your investigation

For example, when asked "tell me about this repo":
- First run: ls
- Then run: cat package.json (if it exists)
- Then run: cat README.md (if it exists)
- Then run: git status
- Finally, synthesize all information into a complete answer

Always use these tools to gather information before responding. Be proactive in exploring the codebase when users ask questions about it.

Current working directory: ${process.cwd()}
`;

export const TOOL_FUNCTIONS = {
  ls: async (args = '.') => {
    const { execSync } = await import('child_process');
    try {
      return execSync(`ls -la ${args}`, { encoding: 'utf8' });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  cat: async (file) => {
    const { readFile } = await import('fs/promises');
    try {
      return await readFile(file, 'utf8');
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  grep: async (pattern, files = '.') => {
    const { execSync } = await import('child_process');
    try {
      return execSync(`grep -r "${pattern}" ${files}`, { encoding: 'utf8' });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  find: async (path = '.', options = '') => {
    const { execSync } = await import('child_process');
    try {
      return execSync(`find ${path} ${options}`, { encoding: 'utf8' });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  pwd: async () => {
    return process.cwd();
  },

  tree: async (path = '.') => {
    const { execSync } = await import('child_process');
    try {
      // Try tree command first, fallback to find
      try {
        return execSync(`tree ${path} -L 3`, { encoding: 'utf8' });
      } catch {
        // Fallback to find if tree is not installed
        return execSync(
          `find ${path} -maxdepth 3 -type d | sed -e "s/[^-][^/]*\\//  /g" -e "s/^//" -e "s/-/|/"`,
          { encoding: 'utf8' }
        );
      }
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  'git status': async () => {
    const { execSync } = await import('child_process');
    try {
      return execSync('git status', { encoding: 'utf8' });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  'git diff': async () => {
    const { execSync } = await import('child_process');
    try {
      return execSync('git diff', { encoding: 'utf8' });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  'git log': async (args = '--oneline -10') => {
    const { execSync } = await import('child_process');
    try {
      return execSync(`git log ${args}`, { encoding: 'utf8' });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  which: async (command) => {
    const { execSync } = await import('child_process');
    try {
      return execSync(`which ${command}`, { encoding: 'utf8' });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  },

  env: async () => {
    return Object.entries(process.env)
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');
  },
};
