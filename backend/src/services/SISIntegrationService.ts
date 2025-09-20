import csv from 'csv-parser';
import fs from 'fs';
import User from '../models/User';
import Alumni from '../models/Alumni';
import Integration from '../models/Integration';

export class SISIntegrationService {
  static async syncFromCSV(filePath: string, institutionId: string) {
    const results: any[] = [];
    
    return new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
          try {
            await this.processStudentData(results, institutionId);
            resolve(results.length);
          } catch (error) {
            reject(error);
          }
        });
    });
  }

  static async syncFromAPI(integration: any) {
    const { config } = integration;
    
    try {
      const response = await fetch(config.endpoint, {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      await this.processStudentData(data.students || data, integration.institutionId);
      
      integration.lastSync = new Date();
      integration.status = 'active';
      await integration.save();
      
      return data.length;
    } catch (error: any) {
      integration.status = 'error';
      integration.errorLog.push(`API sync failed: ${error.message}`);
      await integration.save();
      throw error;
    }
  }

  private static async processStudentData(students: any[], institutionId: string) {
    for (const student of students) {
      const userData = this.mapSISFields(student);
      
      let user = await User.findOne({ email: userData.email });
      
      if (!user) {
        user = new User({
          ...userData,
          institutionId,
          role: userData.yearOfGraduation ? 'alumni' : 'student'
        });
        await user.save();
      } else {
        await User.findByIdAndUpdate(user._id, userData);
      }

      if (userData.yearOfGraduation) {
        await this.createOrUpdateAlumni(user._id, userData);
      }
    }
  }

  private static mapSISFields(sisData: any) {
    return {
      email: sisData.email || sisData.student_email,
      name: `${sisData.first_name} ${sisData.last_name}`,
      department: sisData.major || sisData.department,
      yearOfGraduation: sisData.graduation_year,
      graduationYear: sisData.graduation_year,
      studentId: sisData.student_id
    };
  }

  private static async createOrUpdateAlumni(userId: string, data: any) {
    await Alumni.findOneAndUpdate(
      { userId },
      {
        userId,
        graduationYear: data.yearOfGraduation,
        degree: data.degree,
        major: data.department,
        currentStatus: 'active'
      },
      { upsert: true }
    );
  }
}