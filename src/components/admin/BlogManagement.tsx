import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Save, 
  X, 
  Eye,
  ExternalLink,
  Calendar,
  User,
  Tag
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import DOMPurify from 'dompurify';
import { blogPath, blogWordCount, blogDirection } from '@/utils/blogContent';
import { COUNTRY_DATA } from '@/utils/gameSeoConfigs';

interface Blog {
  id: string;
  country_code?: string | null;
  language?: string | null;
  editorial_status?: string | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image_url?: string;
  author: string;
  published: boolean;
  meta_title?: string;
  meta_description?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

interface BlogFormData {
  country_code?: string | null;
  language?: string;
  editorial_status?: string;
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  featured_image_url?: string;
  author: string;
  published: boolean;
  meta_title?: string;
  meta_description?: string;
  tags: string[];
}

const BlogManagement = () => {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState<BlogFormData>({
    title: '',
    excerpt: '',
    content: '',
    author: 'Midasbuy Team',
    published: false,
    tags: []
  });
  const [tagInput, setTagInput] = useState('');
  const [preview, setPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const importCountryGuides = async () => {
    setImporting(true);
    try {
      const modules = import.meta.glob('/src/data/countryBlogArticles/*.json');
      let count = 0;
      for (const load of Object.values(modules)) {
        const module = await load() as { default: Record<string, unknown> };
        const record = module.default;
        const slug = String(record.slug);
        const { data: existing, error: lookupError } = await supabase.from('blogs').select('id').eq('slug', slug).maybeSingle();
        if (lookupError) throw lookupError;
        if (existing) continue;
        const { id: ignoredId, ...fields } = record;
        const { error } = await supabase.from('blogs').insert({ ...fields, published: false, title: String(record.title), slug, content: String(record.content), country_code: String(record.country_code), language: String(record.language), word_count: blogWordCount(String(record.content), String(record.language)) });
        if (error) throw error;
        count++;
      }
      toast.success(`${count} country guides imported as drafts`);
      await fetchBlogs();
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Import failed'); } finally { setImporting(false); }
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  const fetchBlogs = async () => {
    try {
      const { data, error } = await supabase
        .from('blogs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBlogs(data || []);
    } catch (error) {
      console.error('Error fetching blogs:', error);
      toast.error('Failed to fetch blogs');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('Title and content are required');
      return;
    }

    const wordCount = blogWordCount(formData.content, formData.language || 'en');
    if (formData.country_code && formData.published && (wordCount <= 1000 || formData.editorial_status !== 'reviewed' || !formData.meta_title || !formData.meta_description)) { toast.error('Review, 1000+ words and SEO metadata are required before publishing'); return; }
    try {
      const blogData = {
        ...formData,
        country_code: formData.country_code || null,
        language: formData.language || 'en',
        word_count: wordCount,
        content: DOMPurify.sanitize(formData.content),
        updated_at: new Date().toISOString(),
        slug: formData.slug || undefined, // Let the trigger generate slug if not provided
        meta_title: formData.meta_title || undefined,
        meta_description: formData.meta_description || undefined,
        featured_image_url: formData.featured_image_url || undefined
      };

      if (editingBlog) {
        const { error } = await supabase
          .from('blogs')
          .update(blogData)
          .eq('id', editingBlog.id);

        if (error) throw error;
        toast.success('Blog updated successfully');
      } else {
        const { error } = await supabase
          .from('blogs')
          .insert([blogData]);

        if (error) throw error;
        toast.success('Blog created successfully');
      }

      resetForm();
      fetchBlogs();
    } catch (error) {
      console.error('Error saving blog:', error);
      toast.error('Failed to save blog');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this blog?')) return;

    try {
      const { error } = await supabase
        .from('blogs')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Blog deleted successfully');
      fetchBlogs();
    } catch (error) {
      console.error('Error deleting blog:', error);
      toast.error('Failed to delete blog');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      excerpt: '',
      content: '',
      author: 'Midasbuy Team',
      published: false,
      tags: []
    });
    setTagInput('');
    setEditingBlog(null);
    setIsCreating(false);
  };

  const startEditing = (blog: Blog) => {
    setEditingBlog(blog);
    setFormData({
      country_code: blog.country_code,
      language: blog.language || 'en',
      editorial_status: blog.editorial_status || 'draft',
      title: blog.title,
      slug: blog.slug,
      excerpt: blog.excerpt,
      content: blog.content,
      featured_image_url: blog.featured_image_url || '',
      author: blog.author,
      published: blog.published,
      meta_title: blog.meta_title || '',
      meta_description: blog.meta_description || '',
      tags: blog.tags || []
    });
    setIsCreating(true);
  };

  const startCreating = () => {
    resetForm();
    setIsCreating(true);
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleTagInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-6 bg-muted rounded"></div>
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-20 bg-muted rounded"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Blog Management</h2>
        <Button variant="outline" disabled={importing} onClick={importCountryGuides}>{importing ? 'Importing…' : 'Import country guide drafts'}</Button>
        <Button onClick={startCreating} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create New Blog
        </Button>
      </div>

      {isCreating && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              {editingBlog ? 'Edit Blog' : 'Create New Blog'}
              <Button variant="ghost" size="sm" onClick={resetForm}>
                <X className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Blog title"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="slug">Slug (optional)</Label>
                  <Input
                    id="slug"
                    value={formData.slug || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                    placeholder="Auto-generated if empty"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><Label htmlFor="country">Country</Label><select id="country" className="h-10 w-full border border-input rounded-md bg-background px-3" value={formData.country_code || ''} onChange={e => setFormData(p => ({ ...p, country_code: e.target.value || null }))}><option value="">Global</option>{Object.entries(COUNTRY_DATA).map(([cc, c]) => <option key={cc} value={cc.toLowerCase()}>{c.name}</option>)}</select></div>
                <div><Label htmlFor="language">Language code</Label><Input id="language" value={formData.language || 'en'} onChange={e => setFormData(p => ({ ...p, language: e.target.value }))} /></div>
                <div><Label htmlFor="review">Editorial status</Label><select id="review" className="h-10 w-full border border-input rounded-md bg-background px-3" value={formData.editorial_status || 'draft'} onChange={e => setFormData(p => ({ ...p, editorial_status: e.target.value }))}><option value="draft">Draft</option><option value="checked">Checks complete</option><option value="reviewed">Reviewed</option></select></div>
              </div>
              <div>
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  value={formData.excerpt}
                  onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                  placeholder="Brief description of the blog post"
                  rows={3}
                />
              </div>

              <div>
                <div className="flex items-center justify-between"><Label htmlFor="content">Content * · {blogWordCount(formData.content, formData.language || 'en')} words</Label><Button type="button" variant="ghost" size="sm" onClick={() => setPreview(p => !p)}><Eye className="h-4 w-4 mr-2" />Preview</Button></div>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="Blog content"
                  rows={10}
                  required
                />
              </div>

              {preview && <article lang={formData.language || 'en'} dir={blogDirection(formData.language)} className="blog-copy prose dark:prose-invert max-w-none border-y border-border py-6" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(formData.content) }} />}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="author">Author</Label>
                  <Input
                    id="author"
                    value={formData.author}
                    onChange={(e) => setFormData(prev => ({ ...prev, author: e.target.value }))}
                    placeholder="Author name"
                  />
                </div>
                <div>
                  <Label htmlFor="featured_image">Featured Image URL</Label>
                  <Input
                    id="featured_image"
                    value={formData.featured_image_url || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, featured_image_url: e.target.value }))}
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="tags">Tags</Label>
                <div className="flex gap-2 mb-2">
                  <Input
                    id="tags"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagInputKeyDown}
                    placeholder="Add a tag and press Enter"
                  />
                  <Button type="button" onClick={addTag} variant="outline">
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="meta_title">Meta Title (SEO)</Label>
                  <Input
                    id="meta_title"
                    value={formData.meta_title || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, meta_title: e.target.value }))}
                    placeholder="SEO title"
                  />
                </div>
                <div>
                  <Label htmlFor="meta_description">Meta Description (SEO)</Label>
                  <Input
                    id="meta_description"
                    value={formData.meta_description || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, meta_description: e.target.value }))}
                    placeholder="SEO description"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="published"
                  checked={formData.published}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, published: checked }))}
                />
                <Label htmlFor="published">Published</Label>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex items-center gap-2">
                  <Save className="h-4 w-4" />
                  {editingBlog ? 'Update Blog' : 'Create Blog'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {blogs.map((blog) => (
          <Card key={blog.id}>
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold">{blog.title}</h3>
                    <Badge variant={blog.published ? "default" : "secondary"}>
                      {blog.published ? "Published" : "Draft"}
                    </Badge>
                  </div>
                  
                  {blog.excerpt && (
                    <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                      {blog.excerpt}
                    </p>
                  )}

                  <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      <span>{blog.author}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDistanceToNow(new Date(blog.created_at), { addSuffix: true })}</span>
                    </div>
                  </div>

                  {blog.tags && blog.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {blog.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          <Tag className="h-2 w-2 mr-1" />
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 ml-4">
                  {blog.published && (
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <a
                        href={blogPath(blog)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" />
                        View
                      </a>
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startEditing(blog)}
                  >
                    <Edit2 className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(blog.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {blogs.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <div className="text-muted-foreground">
                <Edit2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No blogs yet</h3>
                <p className="mb-4">Create your first blog post to get started.</p>
                <Button variant="outline" disabled={importing} onClick={importCountryGuides}>{importing ? 'Importing…' : 'Import country guide drafts'}</Button>
        <Button onClick={startCreating}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Blog
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default BlogManagement;