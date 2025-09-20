import axios from 'axios';
// import * as pdf from 'pdf-parse'; // Commented out due to missing dependency
import fs from 'fs';

export interface ParsedProfileData {
  name?: string;
  email?: string;
  bio?: string;
  skills?: string[];
  experiences?: {
    title: string;
    company: string;
    startDate: Date;
    endDate?: Date;
    description: string;
  }[];
  projects?: {
    title: string;
    description: string;
    technologies: string[];
    url?: string;
  }[];
  linkedin?: string;
  github?: string;
  location?: string;
  currentPosition?: string;
  currentCompany?: string;
}

export class ProfileAutoFillService {
  
  // Parse resume PDF and extract data (mock implementation)
  static async parseResume(filePath: string): Promise<ParsedProfileData> {
    try {
      // Mock implementation - in production, use pdf-parse
      const mockData: ParsedProfileData = {
        name: 'John Doe',
        email: 'john.doe@example.com',
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
        experiences: [{
          title: 'Software Developer',
          company: 'Tech Corp',
          startDate: new Date('2022-01-01'),
          description: 'Developed web applications using modern technologies'
        }],
        projects: [{
          title: 'E-commerce Platform',
          description: 'Built a full-stack e-commerce solution',
          technologies: ['React', 'Node.js', 'MongoDB']
        }]
      };
      
      return mockData;
    } catch (error) {
      console.error('Resume parsing error:', error);
      throw new Error('Failed to parse resume');
    }
  }

  // Extract structured data from text using regex patterns
  private static extractDataFromText(text: string): ParsedProfileData {
    const result: ParsedProfileData = {};

    // Extract name (usually first line or after "Name:")
    const nameMatch = text.match(/^([A-Z][a-z]+ [A-Z][a-z]+)/m) || 
                     text.match(/Name[:\s]+([A-Z][a-z]+ [A-Z][a-z]+)/i);
    if (nameMatch) result.name = nameMatch[1].trim();

    // Extract email
    const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) result.email = emailMatch[1];

    // Extract LinkedIn
    const linkedinMatch = text.match(/linkedin\.com\/in\/([a-zA-Z0-9-]+)/i);
    if (linkedinMatch) result.linkedin = `https://linkedin.com/in/${linkedinMatch[1]}`;

    // Extract GitHub
    const githubMatch = text.match(/github\.com\/([a-zA-Z0-9-]+)/i);
    if (githubMatch) result.github = `https://github.com/${githubMatch[1]}`;

    // Extract skills (look for skills section)
    const skillsSection = text.match(/(?:Skills|Technical Skills|Technologies)[:\s]+(.*?)(?:\n\n|\n[A-Z])/is);
    if (skillsSection) {
      const skillsText = skillsSection[1];
      result.skills = skillsText
        .split(/[,•\n]/)
        .map(skill => skill.trim())
        .filter(skill => skill.length > 0 && skill.length < 30);
    }

    // Extract experiences
    result.experiences = this.extractExperiences(text);

    // Extract projects
    result.projects = this.extractProjects(text);

    return result;
  }

  private static extractExperiences(text: string): any[] {
    const experiences = [];
    const expSection = text.match(/(?:Experience|Work Experience|Employment)[:\s]+(.*?)(?:\n\n[A-Z]|$)/is);
    
    if (expSection) {
      const expText = expSection[1];
      const jobEntries = expText.split(/\n(?=[A-Z])/);
      
      for (const entry of jobEntries) {
        const titleMatch = entry.match(/^([^,\n]+)/);
        const companyMatch = entry.match(/(?:at|@)\s*([^,\n]+)/i);
        const dateMatch = entry.match(/(\d{4})\s*[-–]\s*(\d{4}|Present)/i);
        
        if (titleMatch && companyMatch) {
          experiences.push({
            title: titleMatch[1].trim(),
            company: companyMatch[1].trim(),
            startDate: dateMatch ? new Date(dateMatch[1]) : new Date(),
            endDate: dateMatch && dateMatch[2] !== 'Present' ? new Date(dateMatch[2]) : undefined,
            description: entry.replace(/^[^\n]+\n/, '').trim()
          });
        }
      }
    }
    
    return experiences;
  }

  private static extractProjects(text: string): any[] {
    const projects = [];
    const projSection = text.match(/(?:Projects|Personal Projects)[:\s]+(.*?)(?:\n\n[A-Z]|$)/is);
    
    if (projSection) {
      const projText = projSection[1];
      const projectEntries = projText.split(/\n(?=[A-Z])/);
      
      for (const entry of projectEntries) {
        const titleMatch = entry.match(/^([^,\n]+)/);
        const urlMatch = entry.match(/(https?:\/\/[^\s]+)/);
        const techMatch = entry.match(/(?:Technologies|Tech Stack|Built with)[:\s]+([^\n]+)/i);
        
        if (titleMatch) {
          projects.push({
            title: titleMatch[1].trim(),
            description: entry.replace(/^[^\n]+\n/, '').trim(),
            technologies: techMatch ? techMatch[1].split(/[,•]/).map(t => t.trim()) : [],
            url: urlMatch ? urlMatch[1] : undefined
          });
        }
      }
    }
    
    return projects;
  }

  // Fetch LinkedIn profile data
  static async fetchLinkedInData(profileUrl: string): Promise<ParsedProfileData> {
    try {
      // Extract username from URL
      const usernameMatch = profileUrl.match(/linkedin\.com\/in\/([^\/]+)/);
      if (!usernameMatch) throw new Error('Invalid LinkedIn URL');

      // Note: This is a simplified version. In production, you'd use LinkedIn API
      // For now, we'll extract what we can from the URL and return mock data
      const username = usernameMatch[1];
      
      return {
        linkedin: profileUrl,
        name: username.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
      };
    } catch (error) {
      console.error('LinkedIn fetch error:', error);
      throw new Error('Failed to fetch LinkedIn data');
    }
  }

  // Fetch GitHub profile data
  static async fetchGitHubData(profileUrl: string): Promise<ParsedProfileData> {
    try {
      const usernameMatch = profileUrl.match(/github\.com\/([^\/]+)/);
      if (!usernameMatch) throw new Error('Invalid GitHub URL');

      const username = usernameMatch[1];
      
      // Fetch user data from GitHub API
      const userResponse = await axios.get(`https://api.github.com/users/${username}`);
      const userData = userResponse.data;

      // Fetch repositories
      const reposResponse = await axios.get(`https://api.github.com/users/${username}/repos?sort=updated&per_page=10`);
      const repos = reposResponse.data;

      // Extract skills from repository languages
      const languages = new Set<string>();
      for (const repo of repos) {
        if (repo.language) languages.add(repo.language);
      }

      // Convert repos to projects
      const projects = repos.slice(0, 5).map((repo: any) => ({
        title: repo.name,
        description: repo.description || 'No description available',
        technologies: repo.language ? [repo.language] : [],
        url: repo.html_url
      }));

      return {
        name: userData.name || userData.login,
        bio: userData.bio,
        github: profileUrl,
        location: userData.location,
        skills: Array.from(languages),
        projects
      };
    } catch (error) {
      console.error('GitHub fetch error:', error);
      throw new Error('Failed to fetch GitHub data');
    }
  }

  // Merge multiple data sources
  static mergeProfileData(...dataSources: ParsedProfileData[]): ParsedProfileData {
    const merged: ParsedProfileData = {};

    for (const data of dataSources) {
      // Merge simple fields (prefer non-empty values)
      if (data.name && !merged.name) merged.name = data.name;
      if (data.email && !merged.email) merged.email = data.email;
      if (data.bio && !merged.bio) merged.bio = data.bio;
      if (data.linkedin && !merged.linkedin) merged.linkedin = data.linkedin;
      if (data.github && !merged.github) merged.github = data.github;
      if (data.location && !merged.location) merged.location = data.location;
      if (data.currentPosition && !merged.currentPosition) merged.currentPosition = data.currentPosition;
      if (data.currentCompany && !merged.currentCompany) merged.currentCompany = data.currentCompany;

      // Merge arrays (combine and deduplicate)
      if (data.skills) {
        merged.skills = [...(merged.skills || []), ...data.skills];
        merged.skills = [...new Set(merged.skills)]; // Remove duplicates
      }

      if (data.experiences) {
        merged.experiences = [...(merged.experiences || []), ...data.experiences];
      }

      if (data.projects) {
        merged.projects = [...(merged.projects || []), ...data.projects];
      }
    }

    return merged;
  }
}