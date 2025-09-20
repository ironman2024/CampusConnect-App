import Alumni from '../models/Alumni';
import JobOpportunity from '../models/JobOpportunity';

export interface AlumniMapData {
  location: {
    lat: number;
    lng: number;
    city: string;
    country: string;
  };
  count: number;
  industries: { [key: string]: number };
  companies: { [key: string]: number };
  hiringCount: number;
  avgSalary?: number;
}

export interface PredictiveInsight {
  category: string;
  prediction: string;
  confidence: number;
  timeframe: string;
  dataPoints: number;
}

export class AlumniAnalyticsService {
  static async getAlumniMapData(filters?: {
    industry?: string;
    company?: string;
    skills?: string[];
    hiringOnly?: boolean;
  }): Promise<AlumniMapData[]> {
    const query: any = {};
    
    if (filters?.industry) query.industry = filters.industry;
    if (filters?.company) query.currentCompany = filters.company;
    if (filters?.skills) query.skills = { $in: filters.skills };
    if (filters?.hiringOnly) query.isHiring = true;

    const alumni = await Alumni.find(query).select(
      'location industry currentCompany isHiring salary skills'
    );

    const locationMap = new Map<string, AlumniMapData>();

    alumni.forEach((alumnus: any) => {
      if (!alumnus.location?.coordinates) return;

      const key = `${alumnus.location.city}-${alumnus.location.country}`;
      
      if (!locationMap.has(key)) {
        locationMap.set(key, {
          location: {
            lat: alumnus.location.coordinates[1],
            lng: alumnus.location.coordinates[0],
            city: alumnus.location.city,
            country: alumnus.location.country
          },
          count: 0,
          industries: {},
          companies: {},
          hiringCount: 0
        });
      }

      const data = locationMap.get(key)!;
      data.count++;
      
      if (alumnus.industry) {
        data.industries[alumnus.industry] = (data.industries[alumnus.industry] || 0) + 1;
      }
      
      if (alumnus.currentCompany) {
        data.companies[alumnus.currentCompany] = (data.companies[alumnus.currentCompany] || 0) + 1;
      }
      
      if (alumnus.isHiring) {
        data.hiringCount++;
      }
    });

    return Array.from(locationMap.values());
  }

  static async getIndustryDistribution(): Promise<{ [key: string]: number }> {
    const result = await Alumni.aggregate([
      { $group: { _id: '$industry', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    return result.reduce((acc: any, item: any) => {
      acc[item._id || 'Unknown'] = item.count;
      return acc;
    }, {});
  }

  static async getSkillTrends(): Promise<{ skill: string; growth: number; count: number }[]> {
    const currentYear = new Date().getFullYear();
    
    const [currentSkills, previousSkills] = await Promise.all([
      Alumni.aggregate([
        { $match: { updatedAt: { $gte: new Date(currentYear, 0, 1) } } },
        { $unwind: '$skills' },
        { $group: { _id: '$skills', count: { $sum: 1 } } }
      ]),
      Alumni.aggregate([
        { $match: { updatedAt: { $gte: new Date(currentYear - 1, 0, 1), $lt: new Date(currentYear, 0, 1) } } },
        { $unwind: '$skills' },
        { $group: { _id: '$skills', count: { $sum: 1 } } }
      ])
    ]);

    const currentMap = new Map(currentSkills.map((s: any) => [s._id, s.count]));
    const previousMap = new Map(previousSkills.map((s: any) => [s._id, s.count]));

    const trends = Array.from(currentMap.entries()).map(([skill, currentCount]) => {
      const previousCount = (previousMap.get(skill) as number) || 0;
      const growth = previousCount > 0 ? (((currentCount as number) - previousCount) / previousCount) * 100 : 100;
      
      return { skill: skill as string, growth, count: currentCount as number };
    });

    return trends.sort((a, b) => b.growth - a.growth).slice(0, 20);
  }

  static async generatePredictiveInsights(): Promise<PredictiveInsight[]> {
    const insights: PredictiveInsight[] = [];

    // Industry growth prediction
    const industryTrends = await this.getIndustryGrowthTrends();
    const fastestGrowingIndustry = industryTrends[0];
    
    if (fastestGrowingIndustry) {
      insights.push({
        category: 'Industry Growth',
        prediction: `${fastestGrowingIndustry.industry} sector will grow by ${Math.round(fastestGrowingIndustry.projectedGrowth)}% by 2026`,
        confidence: 0.75,
        timeframe: '2026',
        dataPoints: fastestGrowingIndustry.dataPoints
      });
    }

    // Skill demand prediction
    const skillTrends = await this.getSkillTrends();
    const topSkill = skillTrends[0];
    
    if (topSkill && topSkill.growth > 50) {
      insights.push({
        category: 'Skill Demand',
        prediction: `${topSkill.skill} professionals will increase by ${Math.round(topSkill.growth)}% in the next 2 years`,
        confidence: 0.68,
        timeframe: '2026',
        dataPoints: topSkill.count
      });
    }

    // Hiring trends
    const hiringData = await Alumni.countDocuments({ isHiring: true });
    const totalAlumni = await Alumni.countDocuments();
    const hiringRate = (hiringData / totalAlumni) * 100;

    insights.push({
      category: 'Hiring Trends',
      prediction: `${Math.round(hiringRate)}% of alumni are actively hiring, indicating strong job market`,
      confidence: 0.85,
      timeframe: 'Current',
      dataPoints: totalAlumni
    });

    return insights;
  }

  static async getCompanyDistribution(): Promise<{ company: string; count: number; isHiring: number }[]> {
    const result = await Alumni.aggregate([
      { $match: { currentCompany: { $exists: true, $ne: null } } },
      {
        $group: {
          _id: '$currentCompany',
          count: { $sum: 1 },
          isHiring: { $sum: { $cond: ['$isHiring', 1, 0] } }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 50 }
    ]);

    return result.map((item: any) => ({
      company: item._id,
      count: item.count,
      isHiring: item.isHiring
    }));
  }

  private static async getIndustryGrowthTrends(): Promise<Array<{
    industry: string;
    projectedGrowth: number;
    dataPoints: number;
  }>> {
    const currentYear = new Date().getFullYear();
    
    const yearlyData = await Alumni.aggregate([
      {
        $match: {
          graduationYear: { $gte: currentYear - 5 },
          industry: { $exists: true }
        }
      },
      {
        $group: {
          _id: { industry: '$industry', year: '$graduationYear' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1 } }
    ]);

    const industryTrends = new Map<string, number[]>();
    
    yearlyData.forEach((item: any) => {
      const industry = item._id.industry;
      if (!industryTrends.has(industry)) {
        industryTrends.set(industry, []);
      }
      industryTrends.get(industry)!.push(item.count);
    });

    return Array.from(industryTrends.entries())
      .map(([industry, counts]) => {
        const growth = counts.length > 1 ? 
          ((counts[counts.length - 1] - counts[0]) / counts[0]) * 100 : 0;
        
        return {
          industry,
          projectedGrowth: growth * 1.2, // Simple projection
          dataPoints: counts.reduce((a, b) => a + b, 0)
        };
      })
      .sort((a, b) => b.projectedGrowth - a.projectedGrowth);
  }
}