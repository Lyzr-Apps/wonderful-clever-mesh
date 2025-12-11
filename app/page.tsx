'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, ChevronDown, Plus, X, Download } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface Engagement {
  id: string
  type: string
  name: string
  date?: string
  timeline?: string
  expected_attendees?: number
  expected_reach?: number
  deliverables: string[]
}

interface ResultsData {
  evaluation_summary: {
    organization_name: string
    overall_score: number
    qualification_status: 'highly_qualified' | 'qualified' | 'needs_improvement'
    qualification_color: 'green' | 'yellow' | 'red'
  }
  budget_estimate: {
    currency: string
    min_amount: number
    max_amount: number
    min_formatted: string
    max_formatted: string
    estimate_type: string
  }
  criteria_breakdown: Array<{
    criterion: string
    weight: string
    score: number
    explanation: string
  }>
  engagement_breakdown?: Array<{
    engagement_name: string
    engagement_type: string
    base_value: number
    diminishing_factor: string
    final_value: number
    final_formatted: string
  }>
  evaluation_narrative: string
  email_notification: {
    sent: boolean
    recipient: string
    reason: string
  }
}

export default function HomePage() {
  const [engagementType, setEngagementType] = useState('single')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<ResultsData | null>(null)
  const [showNotification, setShowNotification] = useState(false)
  const resultsRef = useRef<HTMLDivElement>(null)

  const [formData, setFormData] = useState({
    organization_name: '',
    website: '',
    description: '',
    social_links: { twitter: '', linkedin: '' },
    audience_size: '',
    demographics: '',
    engagement_rate: '',
    geographic_reach: '',
    partnership_goals: '',
    past_collaborations: '',
    lyzr_team_email: 'partnerships@lyzr.ai',
    engagements: [{ id: '1', type: 'event', name: '', date: '', expected_attendees: '', deliverables: [] }] as Engagement[],
  })

  const [currentDeliverable, setCurrentDeliverable] = useState<{ [key: string]: string }>({})

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSocialLinkChange = (platform: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      social_links: { ...prev.social_links, [platform]: value }
    }))
  }

  const handleEngagementChange = (id: string, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      engagements: prev.engagements.map(eng =>
        eng.id === id ? { ...eng, [field]: value } : eng
      )
    }))
  }

  const addDeliverable = (engagementId: string) => {
    const deliverable = currentDeliverable[engagementId]?.trim()
    if (!deliverable) return

    setFormData(prev => ({
      ...prev,
      engagements: prev.engagements.map(eng =>
        eng.id === engagementId
          ? { ...eng, deliverables: [...eng.deliverables, deliverable] }
          : eng
      )
    }))
    setCurrentDeliverable(prev => ({ ...prev, [engagementId]: '' }))
  }

  const removeDeliverable = (engagementId: string, index: number) => {
    setFormData(prev => ({
      ...prev,
      engagements: prev.engagements.map(eng =>
        eng.id === engagementId
          ? { ...eng, deliverables: eng.deliverables.filter((_, i) => i !== index) }
          : eng
      )
    }))
  }

  const addEngagement = () => {
    const newId = Date.now().toString()
    setFormData(prev => ({
      ...prev,
      engagements: [...prev.engagements, { id: newId, type: 'event', name: '', date: '', expected_attendees: '', deliverables: [] }]
    }))
  }

  const removeEngagement = (id: string) => {
    if (formData.engagements.length === 1) return
    setFormData(prev => ({
      ...prev,
      engagements: prev.engagements.filter(eng => eng.id !== id)
    }))
  }

  const validateForm = (): boolean => {
    if (!formData.organization_name.trim()) return false
    if (!formData.audience_size.trim()) return false
    if (engagementType === 'multi' && formData.engagements.length === 0) return false
    if (engagementType === 'single' && !formData.engagements[0].name.trim()) return false
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      alert('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      const payload = {
        organization_name: formData.organization_name,
        website: formData.website,
        description: formData.description,
        social_links: formData.social_links,
        audience_size: parseInt(formData.audience_size) || 0,
        demographics: formData.demographics,
        engagement_rate: parseFloat(formData.engagement_rate) || 0,
        geographic_reach: formData.geographic_reach,
        engagement_type: engagementType,
        engagements: formData.engagements.map(eng => ({
          type: eng.type,
          name: eng.name,
          date: eng.date,
          timeline: eng.timeline,
          expected_attendees: eng.expected_attendees ? parseInt(eng.expected_attendees) : undefined,
          expected_reach: eng.expected_reach ? parseInt(eng.expected_reach) : undefined,
          deliverables: eng.deliverables
        })),
        partnership_goals: formData.partnership_goals,
        past_collaborations: formData.past_collaborations,
        lyzr_team_email: formData.lyzr_team_email
      }

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Evaluate this partnership proposal: ${JSON.stringify(payload)}`,
          agent_id: '693a7d3b7836e33f0233f899'
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        const parsedResponse = typeof data.response === 'string' ? JSON.parse(data.response) : data.response
        const resultData = parsedResponse.result || parsedResponse

        setResults(resultData as ResultsData)
        setShowNotification(resultData.email_notification?.sent || false)

        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth' })
        }, 100)
      } else {
        alert('Failed to evaluate proposal. Please try again.')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const downloadEstimate = () => {
    if (!results) return

    const content = `PARTNERSHIP PROPOSAL EVALUATION
=====================================

Organization: ${results.evaluation_summary.organization_name}
Overall Score: ${results.evaluation_summary.overall_score}/100
Status: ${results.evaluation_summary.qualification_status.toUpperCase()}

BUDGET ESTIMATE
Budget Range: ${results.budget_estimate.min_formatted} - ${results.budget_estimate.max_formatted}
Estimate Type: ${results.budget_estimate.estimate_type}

CRITERIA BREAKDOWN
${results.criteria_breakdown.map(c => `
${c.criterion} (Weight: ${c.weight})
Score: ${c.score}/100
${c.explanation}`).join('\n')}

EVALUATION SUMMARY
${results.evaluation_narrative}

Generated: ${new Date().toLocaleDateString('en-IN')}
`

    const blob = new Blob([content], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Partnership_Estimate_${results.evaluation_summary.organization_name}.txt`
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
  }

  const getScoreBadgeColor = (score: number) => {
    if (score >= 70) return 'bg-green-100 text-green-800'
    if (score >= 50) return 'bg-yellow-100 text-yellow-800'
    return 'bg-red-100 text-red-800'
  }

  const getQualificationColor = (status: string) => {
    if (status === 'green') return 'bg-green-100 text-green-800'
    if (status === 'yellow') return 'bg-yellow-100 text-yellow-800'
    return 'bg-red-100 text-red-800'
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <h1 className="text-4xl font-bold mb-2">Lyzr Partnership Portal</h1>
          <p className="text-indigo-100 text-lg">Discover Your Partnership Potential</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Engagement Type Selector */}
        <div className="mb-8">
          <div className="flex gap-4">
            <Button
              variant={engagementType === 'single' ? 'default' : 'outline'}
              onClick={() => setEngagementType('single')}
              className={engagementType === 'single' ? 'bg-indigo-600 text-white' : ''}
            >
              Single Engagement
            </Button>
            <Button
              variant={engagementType === 'multi' ? 'default' : 'outline'}
              onClick={() => setEngagementType('multi')}
              className={engagementType === 'multi' ? 'bg-indigo-600 text-white' : ''}
            >
              Multi-Engagement Partnership
            </Button>
          </div>
        </div>

        {/* Proposal Form */}
        <form onSubmit={handleSubmit} className="space-y-8 mb-12">
          {/* Organization Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-indigo-600">Organization Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name *</label>
                <Input
                  placeholder="Your organization name"
                  value={formData.organization_name}
                  onChange={(e) => handleInputChange('organization_name', e.target.value)}
                  className="border-gray-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                <Input
                  placeholder="https://example.com"
                  value={formData.website}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  className="border-gray-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <Textarea
                  placeholder="Tell us about your organization..."
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="border-gray-300 min-h-24"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Twitter Handle</label>
                  <Input
                    placeholder="@yourhandle"
                    value={formData.social_links.twitter}
                    onChange={(e) => handleSocialLinkChange('twitter', e.target.value)}
                    className="border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">LinkedIn Profile</label>
                  <Input
                    placeholder="linkedin.com/in/yourprofile"
                    value={formData.social_links.linkedin}
                    onChange={(e) => handleSocialLinkChange('linkedin', e.target.value)}
                    className="border-gray-300"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Audience Metrics */}
          <Card>
            <CardHeader>
              <CardTitle className="text-indigo-600">Audience Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Audience Size *</label>
                <Input
                  type="number"
                  placeholder="e.g., 50000"
                  value={formData.audience_size}
                  onChange={(e) => handleInputChange('audience_size', e.target.value)}
                  className="border-gray-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Demographics</label>
                <Textarea
                  placeholder="e.g., Software developers, 25-35 age group, 70% India"
                  value={formData.demographics}
                  onChange={(e) => handleInputChange('demographics', e.target.value)}
                  className="border-gray-300 min-h-20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Engagement Rate (%)</label>
                <Input
                  type="number"
                  step="0.1"
                  placeholder="e.g., 4.5"
                  value={formData.engagement_rate}
                  onChange={(e) => handleInputChange('engagement_rate', e.target.value)}
                  className="border-gray-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Geographic Reach</label>
                <Textarea
                  placeholder="e.g., Pan-India with focus on Bangalore, Chennai, Hyderabad"
                  value={formData.geographic_reach}
                  onChange={(e) => handleInputChange('geographic_reach', e.target.value)}
                  className="border-gray-300 min-h-20"
                />
              </div>
            </CardContent>
          </Card>

          {/* Engagement Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-indigo-600">
                {engagementType === 'single' ? 'Engagement Details' : 'Partnership Activities'}
              </CardTitle>
              {engagementType === 'multi' && (
                <CardDescription>Add all activities and engagements for your partnership</CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {formData.engagements.map((engagement, idx) => (
                <div key={engagement.id} className="border border-gray-200 rounded-lg p-4 space-y-4 bg-gray-50">
                  <div className="flex justify-between items-start">
                    <h4 className="font-medium text-gray-900">
                      {engagementType === 'multi' ? `Activity ${idx + 1}` : 'Activity'}
                    </h4>
                    {engagementType === 'multi' && formData.engagements.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEngagement(engagement.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Activity Type *</label>
                      <Select value={engagement.type} onValueChange={(value) => handleEngagementChange(engagement.id, 'type', value)}>
                        <SelectTrigger className="border-gray-300">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="event">Event</SelectItem>
                          <SelectItem value="webinar">Webinar</SelectItem>
                          <SelectItem value="content">Content Collaboration</SelectItem>
                          <SelectItem value="workshop">Workshop</SelectItem>
                          <SelectItem value="podcast">Podcast</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Activity Name *</label>
                      <Input
                        placeholder="e.g., DevConf 2025"
                        value={engagement.name}
                        onChange={(e) => handleEngagementChange(engagement.id, 'name', e.target.value)}
                        className="border-gray-300"
                      />
                    </div>
                  </div>

                  {(engagement.type === 'event' || engagement.type === 'workshop') && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                        <Input
                          type="date"
                          value={engagement.date || ''}
                          onChange={(e) => handleEngagementChange(engagement.id, 'date', e.target.value)}
                          className="border-gray-300"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Expected Attendees</label>
                        <Input
                          type="number"
                          placeholder="e.g., 500"
                          value={engagement.expected_attendees || ''}
                          onChange={(e) => handleEngagementChange(engagement.id, 'expected_attendees', e.target.value)}
                          className="border-gray-300"
                        />
                      </div>
                    </div>
                  )}

                  {(engagement.type === 'webinar' || engagement.type === 'podcast') && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Timeline</label>
                        <Input
                          placeholder="e.g., Q1 2025"
                          value={engagement.timeline || ''}
                          onChange={(e) => handleEngagementChange(engagement.id, 'timeline', e.target.value)}
                          className="border-gray-300"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Expected Reach</label>
                        <Input
                          type="number"
                          placeholder="e.g., 5000"
                          value={engagement.expected_reach || ''}
                          onChange={(e) => handleEngagementChange(engagement.id, 'expected_reach', e.target.value)}
                          className="border-gray-300"
                        />
                      </div>
                    </div>
                  )}

                  {engagement.type === 'content' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Timeline</label>
                      <Input
                        placeholder="e.g., Q2 2025"
                        value={engagement.timeline || ''}
                        onChange={(e) => handleEngagementChange(engagement.id, 'timeline', e.target.value)}
                        className="border-gray-300"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Deliverables</label>
                    <div className="flex gap-2 mb-2">
                      <Input
                        placeholder="Add a deliverable (e.g., logo placement)"
                        value={currentDeliverable[engagement.id] || ''}
                        onChange={(e) => setCurrentDeliverable({ ...currentDeliverable, [engagement.id]: e.target.value })}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            addDeliverable(engagement.id)
                          }
                        }}
                        className="border-gray-300"
                      />
                      <Button
                        type="button"
                        onClick={() => addDeliverable(engagement.id)}
                        variant="outline"
                        className="whitespace-nowrap"
                      >
                        <Plus size={16} />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {engagement.deliverables.map((deliverable, didx) => (
                        <Badge key={didx} variant="secondary" className="bg-indigo-100 text-indigo-800">
                          {deliverable}
                          <button
                            type="button"
                            onClick={() => removeDeliverable(engagement.id, didx)}
                            className="ml-2 hover:text-indigo-600"
                          >
                            <X size={14} />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ))}

              {engagementType === 'multi' && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={addEngagement}
                  className="w-full border-indigo-600 text-indigo-600 hover:bg-indigo-50"
                >
                  <Plus size={16} className="mr-2" />
                  Add Another Engagement
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Partnership Goals & History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-indigo-600">Partnership Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Partnership Goals</label>
                <Textarea
                  placeholder="Describe your objectives and expected outcomes..."
                  value={formData.partnership_goals}
                  onChange={(e) => handleInputChange('partnership_goals', e.target.value)}
                  className="border-gray-300 min-h-24"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Past Collaborations</label>
                <Textarea
                  placeholder="Any previous partnerships or collaborations you'd like to mention..."
                  value={formData.past_collaborations}
                  onChange={(e) => handleInputChange('past_collaborations', e.target.value)}
                  className="border-gray-300 min-h-24"
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-6 text-lg"
          >
            {loading ? 'Evaluating Your Proposal...' : 'Get Sponsorship Estimate'}
          </Button>
        </form>

        {/* Results Section */}
        {results && (
          <div ref={resultsRef} className="space-y-8">
            {/* Notification Dialog */}
            <Dialog open={showNotification} onOpenChange={setShowNotification}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="text-green-600">Proposal Submitted Successfully</DialogTitle>
                  <DialogDescription>
                    Your proposal has been received and forwarded to the Lyzr team. We'll be in touch soon!
                  </DialogDescription>
                </DialogHeader>
              </DialogContent>
            </Dialog>

            {/* Score Overview */}
            <Card className="border-2 border-indigo-200">
              <CardHeader>
                <CardTitle className="text-indigo-600">Evaluation Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-5xl font-bold text-indigo-600 mb-2">
                      {results.evaluation_summary.overall_score}
                    </div>
                    <div className="text-gray-600">Overall Score (out of 100)</div>
                  </div>
                  <div className="text-center">
                    <div className={`inline-block px-6 py-3 rounded-full font-semibold ${getQualificationColor(results.evaluation_summary.qualification_color)}`}>
                      {results.evaluation_summary.qualification_status.replace('_', ' ').toUpperCase()}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-indigo-600 mb-2">
                      {results.budget_estimate.min_formatted} - {results.budget_estimate.max_formatted}
                    </div>
                    <div className="text-gray-600">Conservative Estimate</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Criteria Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-indigo-600">Criteria Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {results.criteria_breakdown.map((criterion, idx) => (
                  <div key={idx} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-semibold text-gray-900">{criterion.criterion}</h4>
                        <p className="text-sm text-gray-600">Weight: {criterion.weight}</p>
                      </div>
                      <Badge className={getScoreBadgeColor(criterion.score)}>
                        {criterion.score}/100
                      </Badge>
                    </div>
                    <p className="text-gray-700 text-sm">{criterion.explanation}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Multi-Engagement Breakdown */}
            {results.engagement_breakdown && results.engagement_breakdown.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-indigo-600">Engagement Allocation</CardTitle>
                  <CardDescription>Sponsorship distribution across activities (with diminishing returns)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {results.engagement_breakdown.map((engagement, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div>
                          <p className="font-medium text-gray-900">{engagement.engagement_name}</p>
                          <p className="text-sm text-gray-600">{engagement.engagement_type} • {engagement.diminishing_factor}</p>
                        </div>
                        <p className="font-semibold text-indigo-600">{engagement.final_formatted}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Evaluation Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-indigo-600">Evaluation Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {results.evaluation_narrative}
                </p>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <Button
                onClick={downloadEstimate}
                variant="outline"
                className="flex-1 border-indigo-600 text-indigo-600 hover:bg-indigo-50"
              >
                <Download size={16} className="mr-2" />
                Download Estimate
              </Button>
              <Button
                onClick={() => {
                  setResults(null)
                  setFormData({
                    organization_name: '',
                    website: '',
                    description: '',
                    social_links: { twitter: '', linkedin: '' },
                    audience_size: '',
                    demographics: '',
                    engagement_rate: '',
                    geographic_reach: '',
                    partnership_goals: '',
                    past_collaborations: '',
                    lyzr_team_email: 'partnerships@lyzr.ai',
                    engagements: [{ id: '1', type: 'event', name: '', date: '', expected_attendees: '', deliverables: [] }],
                  })
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Submit New Proposal
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
