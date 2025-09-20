import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

class BackupService {
  private backupPath = path.join(__dirname, '../../backups');

  async createBackup() {
    try {
      if (!fs.existsSync(this.backupPath)) {
        fs.mkdirSync(this.backupPath, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFile = path.join(this.backupPath, `backup_${timestamp}.json`);

      const collections = ['users', 'alumni', 'events', 'mentorshipmatches'];
      const backup: any = {};

      for (const collectionName of collections) {
        const collection = mongoose.connection.db.collection(collectionName);
        backup[collectionName] = await collection.find({}).toArray();
      }

      fs.writeFileSync(backupFile, JSON.stringify(backup, null, 2));
      
      return { success: true, file: backupFile, timestamp };
    } catch (error) {
      throw new Error(`Backup failed: ${error.message}`);
    }
  }

  async restoreBackup(backupFile: string) {
    try {
      const backupData = JSON.parse(fs.readFileSync(backupFile, 'utf8'));

      for (const [collectionName, data] of Object.entries(backupData)) {
        const collection = mongoose.connection.db.collection(collectionName);
        await collection.deleteMany({});
        if (Array.isArray(data) && data.length > 0) {
          await collection.insertMany(data as any[]);
        }
      }

      return { success: true, message: 'Backup restored successfully' };
    } catch (error) {
      throw new Error(`Restore failed: ${error.message}`);
    }
  }

  async listBackups() {
    try {
      if (!fs.existsSync(this.backupPath)) {
        return [];
      }

      const files = fs.readdirSync(this.backupPath)
        .filter(file => file.startsWith('backup_') && file.endsWith('.json'))
        .map(file => ({
          name: file,
          path: path.join(this.backupPath, file),
          size: fs.statSync(path.join(this.backupPath, file)).size,
          created: fs.statSync(path.join(this.backupPath, file)).mtime
        }))
        .sort((a, b) => b.created.getTime() - a.created.getTime());

      return files;
    } catch (error) {
      throw new Error(`Failed to list backups: ${error.message}`);
    }
  }

  async cleanupOldBackups(retentionDays = 30) {
    try {
      const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
      const backups = await this.listBackups();
      
      let deletedCount = 0;
      for (const backup of backups) {
        if (backup.created < cutoffDate) {
          fs.unlinkSync(backup.path);
          deletedCount++;
        }
      }

      return { deletedCount, message: `Cleaned up ${deletedCount} old backups` };
    } catch (error) {
      throw new Error(`Cleanup failed: ${error.message}`);
    }
  }
}

export default new BackupService();