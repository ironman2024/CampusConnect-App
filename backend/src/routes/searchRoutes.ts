import * as express from 'express';
import { Request, Response } from 'express';
import { BlogPost, DSAPost, Comment } from '../models/blogModels';

const router = express.Router();

// Universal search across blog posts and DSA posts
router.get('/posts', async (req: Request, res: Response) => {
  try {
    const { 
      q: searchQuery, 
      type, 
      category, 
      company, 
      difficulty, 
      tags, 
      page = 1, 
      limit = 10 
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const results: any[] = [];

    // Build search filters
    const baseFilter: any = {
      $text: { $search: searchQuery as string }
    };

    if (company) baseFilter.company = company;
    if (tags) {
      const tagArray = (tags as string).split(',');
      baseFilter.tags = { $in: tagArray };
    }

    // Search blog posts
    if (!type || type === 'blog') {
      const blogFilter = { ...baseFilter };
      if (category) blogFilter.category = category;

      const blogPosts = await BlogPost.find(blogFilter, {
        score: { $meta: 'textScore' }
      })
        .populate('author', 'name avatar company role')
        .sort({ score: { $meta: 'textScore' }, isPinned: -1, upvotes: -1 })
        .skip(skip)
        .limit(Number(limit));

      results.push(...blogPosts.map(post => ({
        ...post.toObject(),
        type: 'blog',
        relevanceScore: post.get('score')
      })));
    }

    // Search DSA posts
    if (!type || type === 'dsa') {
      const dsaFilter = { ...baseFilter };
      if (difficulty) dsaFilter.difficulty = difficulty;

      const dsaPosts = await DSAPost.find(dsaFilter, {
        score: { $meta: 'textScore' }
      })
        .populate('author', 'name avatar company role')
        .sort({ score: { $meta: 'textScore' }, upvotes: -1 })
        .skip(skip)
        .limit(Number(limit));

      results.push(...dsaPosts.map(post => ({
        ...post.toObject(),
        type: 'dsa',
        relevanceScore: post.get('score')
      })));
    }

    // Sort combined results by relevance score
    results.sort((a, b) => b.relevanceScore - a.relevanceScore);

    // Apply pagination to combined results
    const paginatedResults = results.slice(0, Number(limit));

    res.json({
      results: paginatedResults,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: results.length,
        hasMore: results.length > Number(limit)
      },
      searchQuery,
      filters: { type, category, company, difficulty, tags }
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Advanced search with filters
router.get('/advanced', async (req: Request, res: Response) => {
  try {
    const {
      q: searchQuery,
      author,
      dateFrom,
      dateTo,
      minUpvotes,
      hasComments,
      sortBy = 'relevance',
      sortOrder = 'desc',
      page = 1,
      limit = 10
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    let filter: any = {};

    // Text search
    if (searchQuery) {
      filter.$text = { $search: searchQuery as string };
    }

    // Author filter
    if (author) {
      // First find users matching the author name
      const User = require('../models/User');
      const users = await User.find({
        name: { $regex: author, $options: 'i' }
      }).select('_id');
      
      if (users.length > 0) {
        filter.author = { $in: users.map((u: any) => u._id) };
      }
    }

    // Date range filter
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom as string);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo as string);
    }

    // Upvotes filter
    if (minUpvotes) {
      filter.upvotes = { $gte: Number(minUpvotes) };
    }

    // Comments filter
    if (hasComments === 'true') {
      filter.comments = { $gt: 0 };
    } else if (hasComments === 'false') {
      filter.comments = 0;
    }

    // Build sort criteria
    let sortCriteria: any = {};
    switch (sortBy) {
      case 'date':
        sortCriteria.createdAt = sortOrder === 'asc' ? 1 : -1;
        break;
      case 'upvotes':
        sortCriteria.upvotes = sortOrder === 'asc' ? 1 : -1;
        break;
      case 'comments':
        sortCriteria.comments = sortOrder === 'asc' ? 1 : -1;
        break;
      case 'relevance':
      default:
        if (searchQuery) {
          sortCriteria.score = { $meta: 'textScore' };
        } else {
          sortCriteria.createdAt = -1;
        }
        break;
    }

    // Search both collections
    const [blogResults, dsaResults] = await Promise.all([
      BlogPost.find(filter, searchQuery ? { score: { $meta: 'textScore' } } : {})
        .populate('author', 'name avatar company role')
        .sort(sortCriteria)
        .skip(skip)
        .limit(Number(limit)),
      
      DSAPost.find(filter, searchQuery ? { score: { $meta: 'textScore' } } : {})
        .populate('author', 'name avatar company role')
        .sort(sortCriteria)
        .skip(skip)
        .limit(Number(limit))
    ]);

    // Combine and format results
    const combinedResults = [
      ...blogResults.map(post => ({ ...post.toObject(), type: 'blog' })),
      ...dsaResults.map(post => ({ ...post.toObject(), type: 'dsa' }))
    ];

    // Re-sort combined results if needed
    if (sortBy === 'relevance' && searchQuery) {
      combinedResults.sort((a, b) => (b as any).score - (a as any).score);
    }

    res.json({
      results: combinedResults.slice(0, Number(limit)),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: combinedResults.length
      },
      searchQuery,
      filters: req.query
    });
  } catch (error) {
    console.error('Advanced search error:', error);
    res.status(500).json({ error: 'Advanced search failed' });
  }
});

// Search suggestions/autocomplete
router.get('/suggestions', async (req: Request, res: Response) => {
  try {
    const { q: query, type = 'all' } = req.query;
    const suggestions: any = {};

    if (type === 'all' || type === 'tags') {
      // Get tag suggestions
      const tagSuggestions = await BlogPost.aggregate([
        { $unwind: '$tags' },
        { $match: { tags: { $regex: query as string, $options: 'i' } } },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);

      const dsaTagSuggestions = await DSAPost.aggregate([
        { $unwind: '$tags' },
        { $match: { tags: { $regex: query as string, $options: 'i' } } },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);

      suggestions.tags = [
        ...tagSuggestions.map(t => ({ tag: t._id, count: t.count, type: 'blog' })),
        ...dsaTagSuggestions.map(t => ({ tag: t._id, count: t.count, type: 'dsa' }))
      ].sort((a, b) => b.count - a.count).slice(0, 10);
    }

    if (type === 'all' || type === 'companies') {
      // Get company suggestions
      const companySuggestions = await BlogPost.aggregate([
        { $match: { company: { $regex: query as string, $options: 'i' } } },
        { $group: { _id: '$company', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);

      suggestions.companies = companySuggestions.map(c => ({
        company: c._id,
        count: c.count
      }));
    }

    if (type === 'all' || type === 'titles') {
      // Get title suggestions
      const titleSuggestions = await BlogPost.find({
        title: { $regex: query as string, $options: 'i' }
      })
        .select('title upvotes')
        .sort({ upvotes: -1 })
        .limit(5);

      const dsaTitleSuggestions = await DSAPost.find({
        title: { $regex: query as string, $options: 'i' }
      })
        .select('title upvotes')
        .sort({ upvotes: -1 })
        .limit(5);

      suggestions.titles = [
        ...titleSuggestions.map(t => ({ title: t.title, type: 'blog' })),
        ...dsaTitleSuggestions.map(t => ({ title: t.title, upvotes: t.upvotes, type: 'dsa' }))
      ];
    }

    res.json(suggestions);
  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({ error: 'Failed to get suggestions' });
  }
});

// Popular searches
router.get('/popular', async (req: Request, res: Response) => {
  try {
    const popularTags = await BlogPost.aggregate([
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    const popularCompanies = await BlogPost.aggregate([
      { $match: { company: { $exists: true, $ne: null } } },
      { $group: { _id: '$company', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const trendingTopics = await BlogPost.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        }
      },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 }, avgUpvotes: { $avg: '$upvotes' } } },
      { $sort: { count: -1, avgUpvotes: -1 } },
      { $limit: 15 }
    ]);

    res.json({
      popularTags: popularTags.map(t => ({ tag: t._id, count: t.count })),
      popularCompanies: popularCompanies.map(c => ({ company: c._id, count: c.count })),
      trendingTopics: trendingTopics.map(t => ({ 
        topic: t._id, 
        count: t.count, 
        avgUpvotes: Math.round(t.avgUpvotes) 
      }))
    });
  } catch (error) {
    console.error('Popular searches error:', error);
    res.status(500).json({ error: 'Failed to get popular searches' });
  }
});

export default router;