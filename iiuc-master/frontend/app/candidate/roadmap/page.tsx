"use client"

import { useEffect, useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { 
  TrendingUp, 
  Book, 
  Clock, 
  Target, 
  ChevronRight, 
  CheckCircle,
  BookOpen,
  Award,
  ArrowRight,
  AlertCircle,
  Download,
  RefreshCw,
  Briefcase,
  GraduationCap,
  ExternalLink,
  Calendar,
  BarChart3,
  Lightbulb,
  Code,
  Rocket,
  Edit3,
  PlayCircle
} from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { savedJobsAPI } from "@/lib/api"
import { CommonNavbar } from "@/components/common-navbar"
import { cn } from "@/lib/utils"

export default function LearningRoadmapPage() {
  const router = useRouter()
  const roadmapRef = useRef<HTMLDivElement>(null)
  const [roadmap, setRoadmap] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [customDuration, setCustomDuration] = useState<string>("")
  const [durationUnit, setDurationUnit] = useState<string>("months")
  const [isEditingDuration, setIsEditingDuration] = useState(false)
  const [generatingCustom, setGeneratingCustom] = useState(false)

  useEffect(() => {
    fetchRoadmap()
  }, [])

  const fetchRoadmap = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await savedJobsAPI.getLearningRoadmap()
      setRoadmap(response.data.roadmap)
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to generate roadmap")
    } finally {
      setLoading(false)
    }
  }

  const generateCustomRoadmap = async () => {
    if (!customDuration || isNaN(Number(customDuration)) || Number(customDuration) <= 0) {
      alert("Please enter a valid duration")
      return
    }

    try {
      setGeneratingCustom(true)
      setError(null)
      
      // Convert duration to months for the API
      let durationInMonths = Number(customDuration)
      if (durationUnit === "weeks") {
        durationInMonths = durationInMonths / 4
      } else if (durationUnit === "years") {
        durationInMonths = durationInMonths * 12
      }

      // For now, we'll fetch the roadmap and adjust it client-side
      // In a production app, you'd send the custom duration to the API
      const response = await savedJobsAPI.getLearningRoadmap()
      const originalRoadmap = response.data.roadmap
      
      // Adjust the time estimates based on custom duration
      const adjustedRoadmap = adjustRoadmapDuration(originalRoadmap, durationInMonths)
      
      setRoadmap(adjustedRoadmap)
      setIsEditingDuration(false)
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to generate custom roadmap")
    } finally {
      setGeneratingCustom(false)
    }
  }

  const adjustRoadmapDuration = (originalRoadmap: any, targetMonths: number) => {
    // Extract current duration estimate
    const currentEstimate = originalRoadmap.total_time_estimate || "6-12 months"
    const currentMonths = parseInt(currentEstimate.split('-')[1] || "12")
    
    const scaleFactor = targetMonths / currentMonths
    
    // Create adjusted roadmap
    const adjusted = {
      ...originalRoadmap,
      total_time_estimate: `${Math.round(targetMonths * 0.8)}-${Math.round(targetMonths)} ${targetMonths > 12 ? 'months' : 'months'}`,
      learning_phases: originalRoadmap.learning_phases?.map((phase: any) => {
        // Adjust phase duration
        const phaseDuration = phase.duration || "4 weeks"
        const phaseWeeks = parseInt(phaseDuration.split(' ')[0] || "4")
        const newWeeks = Math.round(phaseWeeks * scaleFactor)
        
        return {
          ...phase,
          duration: `${newWeeks} weeks`,
          skills: phase.skills?.map((skill: any) => {
            // Adjust skill time estimate
            const skillTime = skill.time_estimate || "2 weeks"
            const skillWeeks = parseInt(skillTime.split(' ')[0] || "2")
            const newSkillWeeks = Math.max(1, Math.round(skillWeeks * scaleFactor))
            
            return {
              ...skill,
              time_estimate: `${newSkillWeeks} ${newSkillWeeks === 1 ? 'week' : 'weeks'}`
            }
          })
        }
      })
    }
    
    return adjusted
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty?.toLowerCase()) {
      case 'beginner':
        return 'bg-slate-100 text-slate-700 border-slate-300'
      case 'intermediate':
        return 'bg-slate-200 text-slate-800 border-slate-400'
      case 'advanced':
        return 'bg-slate-300 text-slate-900 border-slate-500'
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getCategoryIcon = (category: string) => {
    const cat = category?.toLowerCase() || '';
    if (cat.includes('programming') || cat.includes('language')) return Code;
    if (cat.includes('framework') || cat.includes('library')) return Lightbulb;
    if (cat.includes('tool') || cat.includes('devops')) return Rocket;
    if (cat.includes('database')) return BarChart3;
    return Book;
  }

  const downloadAsText = () => {
    if (!roadmap) return;

    let content = `
╔════════════════════════════════════════════════════════════════╗
║              PERSONALIZED LEARNING ROADMAP                      ║
║              Generated on ${new Date().toLocaleDateString()}                        ║
╚════════════════════════════════════════════════════════════════╝

EXECUTIVE SUMMARY
═══════════════════════════════════════════════════════════════════
${roadmap.summary || 'No summary available'}

ROADMAP OVERVIEW
═══════════════════════════════════════════════════════════════════
→ Total Skills Required: ${roadmap.total_skills_needed || 0}
→ Estimated Duration: ${roadmap.total_time_estimate || 'Not specified'}
→ Learning Phases: ${roadmap.learning_phases?.length || 0}
→ Career Paths Available: ${roadmap.career_paths?.length || 0}

`;

    // Skill Gap Analysis
    if (roadmap.skill_gap_analysis) {
      content += `\nSKILL GAP ANALYSIS
═══════════════════════════════════════════════════════════════════\n`;
      
      if (roadmap.skill_gap_analysis.new_skills_needed?.length > 0) {
        content += `\n📌 NEW SKILLS TO LEARN (${roadmap.skill_gap_analysis.new_skills_needed.length}):\n`;
        roadmap.skill_gap_analysis.new_skills_needed.forEach((skill: string, idx: number) => {
          content += `   ${idx + 1}. ${skill}\n`;
        });
      }

      if (roadmap.skill_gap_analysis.skills_to_upgrade?.length > 0) {
        content += `\n📈 SKILLS TO UPGRADE (${roadmap.skill_gap_analysis.skills_to_upgrade.length}):\n`;
        roadmap.skill_gap_analysis.skills_to_upgrade.forEach((item: any, idx: number) => {
          content += `   ${idx + 1}. ${item.skill}: ${item.current_level} → ${item.target_level}\n`;
        });
      }

      if (roadmap.skill_gap_analysis.skills_already_sufficient?.length > 0) {
        content += `\n✓ SKILLS ALREADY SUFFICIENT (${roadmap.skill_gap_analysis.skills_already_sufficient.length}):\n`;
        roadmap.skill_gap_analysis.skills_already_sufficient.forEach((skill: string, idx: number) => {
          content += `   ${idx + 1}. ${skill}\n`;
        });
      }
    }

    // Career Paths
    if (roadmap.career_paths?.length > 0) {
      content += `\n\nCAREER OPPORTUNITIES
═══════════════════════════════════════════════════════════════════\n`;
      roadmap.career_paths.forEach((path: any, idx: number) => {
        content += `\n${idx + 1}. ${path.role}\n`;
        content += `   Readiness: ${path.readiness_percentage || 'N/A'}\n`;
        content += `   Required Phases: ${path.required_phases?.join(', ') || 'All phases'}\n`;
        if (path.job_titles?.length > 0) {
          content += `   Related Positions: ${path.job_titles.join(', ')}\n`;
        }
      });
    }

    // Learning Phases
    if (roadmap.learning_phases?.length > 0) {
      content += `\n\nLEARNING PHASES - DETAILED BREAKDOWN
═══════════════════════════════════════════════════════════════════\n`;
      
      roadmap.learning_phases.forEach((phase: any) => {
        content += `\n${'═'.repeat(67)}\n`;
        content += `PHASE ${phase.phase}: ${phase.title.toUpperCase()}\n`;
        content += `${'═'.repeat(67)}\n`;
        content += `Duration: ${phase.duration}\n`;
        content += `Description: ${phase.description}\n`;
        
        if (phase.prerequisites?.length > 0) {
          content += `Prerequisites: ${phase.prerequisites.join(', ')}\n`;
        }

        content += `\nSkills in this Phase:\n`;
        content += `${'-'.repeat(67)}\n`;

        phase.skills?.forEach((skill: any, skillIdx: number) => {
          content += `\n${skillIdx + 1}. ${skill.skill}\n`;
          content += `   ├─ Type: ${skill.skill_type === 'new' ? 'New Skill' : 'Upgrade Existing'}\n`;
          content += `   ├─ Category: ${skill.category}\n`;
          content += `   ├─ Difficulty: ${skill.difficulty}\n`;
          content += `   ├─ Time Required: ${skill.time_estimate}\n`;
          
          if (skill.skill_type === 'upgrade') {
            content += `   ├─ Current Level: ${skill.current_level}\n`;
            content += `   ├─ Target Level: ${skill.target_level}\n`;
          } else {
            content += `   ├─ Target Level: ${skill.target_level}\n`;
          }

          if (skill.gap_addressed) {
            content += `   ├─ Addresses: ${skill.gap_addressed}\n`;
          }

          content += `   ├─ Learning Path:\n`;
          content += `   │  ${skill.learning_path}\n`;

          if (skill.resources?.length > 0) {
            content += `   ├─ Recommended Resources:\n`;
            skill.resources.forEach((resource: string) => {
              content += `   │  • ${resource}\n`;
            });
          }

          if (skill.unlocks?.length > 0) {
            content += `   └─ Unlocks: ${skill.unlocks.join(', ')}\n`;
          } else {
            content += `   └─ (No prerequisites for other skills)\n`;
          }
        });
      });
    }

    // When to Apply
    content += `\n\n${'═'.repeat(67)}\n`;
    content += `WHEN TO START APPLYING FOR JOBS/INTERNSHIPS\n`;
    content += `${'═'.repeat(67)}\n`;
    content += `\nRECOMMENDED APPLICATION TIMELINE:\n\n`;
    
    if (roadmap.learning_phases?.length > 0) {
      const midPoint = Math.ceil(roadmap.learning_phases.length / 2);
      content += `→ After completing Phase ${midPoint}: Begin looking for internships\n`;
      content += `  (You'll have foundational skills and be ready for entry-level positions)\n\n`;
      content += `→ After completing Phase ${roadmap.learning_phases.length - 1}: Apply for junior positions\n`;
      content += `  (You'll have most required skills with good confidence)\n\n`;
      content += `→ After completing all phases: Target mid-level and specialized roles\n`;
      content += `  (You'll have comprehensive skills for competitive positions)\n\n`;
    }

    content += `\nPROJECT IDEAS TO BUILD YOUR PORTFOLIO:\n`;
    content += `${'-'.repeat(67)}\n`;
    
    if (roadmap.learning_phases?.length > 0) {
      roadmap.learning_phases.forEach((phase: any, idx: number) => {
        content += `\nPhase ${phase.phase} Projects:\n`;
        const phaseSkills = phase.skills?.slice(0, 3).map((s: any) => s.skill).join(', ') || 'various technologies';
        
        if (idx === 0) {
          content += `  • Build a personal portfolio website\n`;
          content += `  • Create a todo list application\n`;
          content += `  • Develop a simple calculator or converter tool\n`;
        } else if (idx === 1) {
          content += `  • Build a full-stack blog or social media clone\n`;
          content += `  • Create an e-commerce product catalog\n`;
          content += `  • Develop a REST API with authentication\n`;
        } else {
          content += `  • Build a real-time chat application\n`;
          content += `  • Create a dashboard with data visualization\n`;
          content += `  • Develop a mobile app or progressive web app\n`;
        }
        content += `  (Using: ${phaseSkills})\n`;
      });
    }

    content += `\n\n${'═'.repeat(67)}\n`;
    content += `Generated by IIUC Career Platform\n`;
    content += `This roadmap is personalized based on your profile and career goals.\n`;
    content += `${'═'.repeat(67)}\n`;

    // Create blob and download
    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learning-roadmap-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  const handleDownload = async () => {
    setDownloading(true);
    try {
      downloadAsText();
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <CommonNavbar />
        <main className="container mx-auto px-6 py-8">
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#633ff3] mx-auto mb-4"></div>
            <p className="text-lg text-gray-600">Generating your personalized learning roadmap...</p>
            <p className="text-sm text-gray-500 mt-2">This may take a moment</p>
          </div>
        </main>
      </div>
    )
  }

  if (error || !roadmap) {
    return (
      <div className="min-h-screen bg-background">
        <CommonNavbar />
        <main className="container mx-auto px-6 py-8">
          <Card className="p-12 text-center">
            <TrendingUp className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Roadmap Available</h3>
            <p className="text-sm text-gray-600 mb-6">
              {error || "Add jobs to your interested list to generate a learning roadmap"}
            </p>
            <Button
              onClick={() => router.push('/candidate/interested-jobs')}
              className="bg-[#633ff3] hover:bg-[#5330d4] text-white"
            >
              Go to Interested Jobs
            </Button>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CommonNavbar />

      <main ref={roadmapRef} className="max-w-7xl mx-auto px-6 py-8">
        {/* Professional Header */}
        <div className="mb-8 pb-6 border-b border-gray-200">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <div className="h-10 w-10 bg-slate-800 rounded-lg flex items-center justify-center">
                  <GraduationCap className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Learning Roadmap</h1>
                  <p className="text-sm text-gray-500 mt-0.5">AI-Generated Career Development Plan</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 max-w-3xl leading-relaxed mt-2">
                Your customized learning path based on career goals, current skills, and target positions.
              </p>
            </div>
            <div className="flex space-x-2 ml-6">
              <Button
                onClick={handleDownload}
                disabled={downloading}
                variant="outline"
                className="h-9 px-4 text-sm"
              >
                <Download className="h-4 w-4 mr-2" />
                {downloading ? 'Preparing...' : 'Download'}
              </Button>
              <Button
                variant="outline"
                onClick={fetchRoadmap}
                className="h-9 px-4 text-sm"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </div>

        {/* Custom Duration Editor */}
        <Card className="mb-6 border border-gray-200">
          <div className="bg-gray-50 px-5 py-3 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-gray-600" />
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Customize Learning Duration</h3>
                  <p className="text-xs text-gray-500">Adjust the roadmap to fit your timeline</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditingDuration(!isEditingDuration)}
                className="text-xs h-8"
              >
                <Edit3 className="h-3 w-3 mr-1.5" />
                {isEditingDuration ? 'Cancel' : 'Edit'}
              </Button>
            </div>
          </div>
          
          {isEditingDuration && (
            <div className="p-5 bg-white">
              <div className="max-w-2xl">
                <p className="text-xs text-gray-600 mb-3">
                  Set your preferred learning timeframe, and we'll adjust the roadmap phases accordingly.
                </p>
                <div className="flex items-end space-x-3">
                  <div className="flex-1">
                    <Label htmlFor="duration" className="text-xs font-medium text-gray-700 mb-1.5 block">
                      Target Duration
                    </Label>
                    <Input
                      id="duration"
                      type="number"
                      min="1"
                      placeholder="Enter duration"
                      value={customDuration}
                      onChange={(e) => setCustomDuration(e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="w-32">
                    <Label htmlFor="unit" className="text-xs font-medium text-gray-700 mb-1.5 block">
                      Unit
                    </Label>
                    <select
                      id="unit"
                      value={durationUnit}
                      onChange={(e) => setDurationUnit(e.target.value)}
                      className="w-full h-9 px-2 border border-gray-300 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                    >
                      <option value="weeks">Weeks</option>
                      <option value="months">Months</option>
                      <option value="years">Years</option>
                    </select>
                  </div>
                  <Button
                    onClick={generateCustomRoadmap}
                    disabled={generatingCustom || !customDuration}
                    className="bg-slate-800 hover:bg-slate-700 text-white h-9 px-4 text-xs"
                  >
                    {generatingCustom ? (
                      <>
                        <RefreshCw className="h-3 w-3 mr-1.5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3 w-3 mr-1.5" />
                        Apply
                      </>
                    )}
                  </Button>
                </div>
                <div className="mt-3 p-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
                  <strong>Tip:</strong> A realistic timeframe is 6-12 months with consistent daily learning.
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Key Metrics Dashboard */}
        <div className="grid grid-cols-4 gap-6 mb-12">
          <Card className="p-6 border-2 border-gray-200 hover:border-blue-500 transition-all hover:shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <span className="text-3xl font-bold text-blue-600">{roadmap.total_skills_needed || 0}</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-900 mb-1">Total Skills</h3>
            <p className="text-xs text-gray-500">Required competencies</p>
          </Card>

          <Card className="p-6 border-2 border-gray-200 hover:border-purple-500 transition-all hover:shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
              <span className="text-3xl font-bold text-purple-600">
                {roadmap.total_time_estimate?.split('-')[0] || 'N/A'}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-gray-900 mb-1">Duration</h3>
            <p className="text-xs text-gray-500">{roadmap.total_time_estimate || 'Estimated time'}</p>
          </Card>

          <Card className="p-6 border-2 border-gray-200 hover:border-green-500 transition-all hover:shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-green-600" />
              </div>
              <span className="text-3xl font-bold text-green-600">{roadmap.learning_phases?.length || 0}</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-900 mb-1">Learning Phases</h3>
            <p className="text-xs text-gray-500">Structured modules</p>
          </Card>

          <Card className="p-4 border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center">
                <Briefcase className="h-4 w-4 text-slate-700" />
              </div>
              <span className="text-2xl font-bold text-slate-900">{roadmap.career_paths?.length || 0}</span>
            </div>
            <h3 className="text-xs font-semibold text-gray-900">Career Paths</h3>
            <p className="text-xs text-gray-500">Target positions</p>
          </Card>
        </div>

        {/* Executive Summary */}
        {roadmap.summary && (
          <Card className="mb-6 border border-gray-200">
            <div className="p-5">
              <div className="flex items-start space-x-3">
                <div className="h-8 w-8 bg-slate-800 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Book className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <h2 className="text-base font-semibold text-gray-900 mb-2">Executive Summary</h2>
                  <p className="text-sm text-gray-700 leading-relaxed">{roadmap.summary}</p>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Skill Gap Analysis */}
        {roadmap.skill_gap_analysis && (
          <Card className="mb-6 border border-gray-200">
            <div className="bg-gray-50 p-5 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <div className="h-8 w-8 bg-slate-800 rounded-lg flex items-center justify-center">
                  <BarChart3 className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-gray-900">Skill Gap Analysis</h2>
                  <p className="text-xs text-gray-500">Current state vs. target requirements</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-3 gap-4">
                {/* New Skills */}
                {roadmap.skill_gap_analysis.new_skills_needed && roadmap.skill_gap_analysis.new_skills_needed.length > 0 && (
                  <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                    <div className="flex items-center space-x-2 mb-3">
                      <AlertCircle className="h-4 w-4 text-gray-700" />
                      <h3 className="text-sm font-semibold text-gray-900">
                        New Skills ({roadmap.skill_gap_analysis.new_skills_needed.length})
                      </h3>
                    </div>
                    <div className="space-y-1.5">
                      {roadmap.skill_gap_analysis.new_skills_needed.map((skill: string, idx: number) => (
                        <div key={idx} className="flex items-start space-x-1.5 text-xs">
                          <ChevronRight className="h-3 w-3 text-gray-600 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-700">{skill}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Skills to Upgrade */}
                {roadmap.skill_gap_analysis.skills_to_upgrade && roadmap.skill_gap_analysis.skills_to_upgrade.length > 0 && (
                  <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                    <div className="flex items-center space-x-2 mb-3">
                      <TrendingUp className="h-4 w-4 text-gray-700" />
                      <h3 className="text-sm font-semibold text-gray-900">
                        To Upgrade ({roadmap.skill_gap_analysis.skills_to_upgrade.length})
                      </h3>
                    </div>
                    <div className="space-y-2">
                      {roadmap.skill_gap_analysis.skills_to_upgrade.map((item: any, idx: number) => (
                        <div key={idx} className="text-xs bg-white rounded p-2 border border-gray-200">
                          <div className="font-medium text-gray-900 mb-0.5">{item.skill}</div>
                          <div className="flex items-center text-xs text-gray-600">
                            <span className="text-gray-600">{item.current_level}</span>
                            <ArrowRight className="h-3 w-3 mx-1.5" />
                            <span className="text-gray-900 font-medium">{item.target_level}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Skills Already Sufficient */}
                {roadmap.skill_gap_analysis.skills_already_sufficient && roadmap.skill_gap_analysis.skills_already_sufficient.length > 0 && (
                  <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                    <div className="flex items-center space-x-2 mb-3">
                      <CheckCircle className="h-4 w-4 text-gray-700" />
                      <h3 className="text-sm font-semibold text-gray-900">
                        Sufficient ({roadmap.skill_gap_analysis.skills_already_sufficient.length})
                      </h3>
                    </div>
                    <div className="space-y-1.5">
                      {roadmap.skill_gap_analysis.skills_already_sufficient.map((skill: string, idx: number) => (
                        <div key={idx} className="flex items-start space-x-1.5 text-xs">
                          <CheckCircle className="h-3 w-3 text-gray-600 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-700">{skill}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}


        {/* Career Opportunities */}
        {roadmap.career_paths && roadmap.career_paths.length > 0 && (
          <Card className="mb-6 border border-gray-200">
            <div className="bg-gray-50 p-5 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <div className="h-8 w-8 bg-slate-800 rounded-lg flex items-center justify-center">
                  <Award className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-gray-900">Career Opportunities</h2>
                  <p className="text-xs text-gray-500">Target positions aligned with your learning path</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {roadmap.career_paths.map((path: any, index: number) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
                    <div className="flex items-start justify-between mb-3">
                      <div className="h-8 w-8 bg-slate-100 rounded-lg flex items-center justify-center">
                        <Briefcase className="h-4 w-4 text-slate-700" />
                      </div>
                      <Badge className="bg-slate-800 text-white border-0 text-xs px-2 py-0.5">
                        {path.readiness_percentage || 'N/A'}
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-sm text-gray-900 mb-3">{path.role}</h3>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-start space-x-1.5">
                        <Target className="h-3 w-3 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <span className="text-gray-500 font-medium">Phases:</span>
                          <span className="ml-1.5 text-gray-700">{path.required_phases?.join(', ') || 'All'}</span>
                        </div>
                      </div>
                      {path.job_titles && path.job_titles.length > 0 && (
                        <div className="pt-2 border-t border-gray-100">
                          <span className="text-xs font-medium text-gray-500 block mb-1.5">Related Positions:</span>
                          <div className="space-y-1">
                            {path.job_titles.map((title: string, idx: number) => (
                              <div key={idx} className="flex items-start space-x-1.5 text-xs text-gray-700">
                                <ChevronRight className="h-3 w-3 text-gray-400 mt-0.5 flex-shrink-0" />
                                <span>{title}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* When to Apply Section */}
        <Card className="mb-6 border border-gray-200">
          <div className="p-5">
            <div className="flex items-start space-x-3 mb-4">
              <div className="h-8 w-8 bg-slate-800 rounded-lg flex items-center justify-center flex-shrink-0">
                <Rocket className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-base font-semibold text-gray-900">When to Start Applying</h2>
                <div className="grid grid-cols-3 gap-4 mt-3">
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="h-6 w-6 bg-slate-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold text-slate-700">1</span>
                      </div>
                      <h3 className="font-semibold text-xs text-gray-900">Internships</h3>
                    </div>
                    <p className="text-xs text-gray-700 mb-1">
                      <span className="font-medium">After Phase {Math.ceil((roadmap.learning_phases?.length || 2) / 2)}</span>
                    </p>
                    <p className="text-xs text-gray-600">
                      Foundation skills ready
                    </p>
                  </div>

                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="h-6 w-6 bg-slate-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold text-slate-700">2</span>
                      </div>
                      <h3 className="font-semibold text-xs text-gray-900">Junior Roles</h3>
                    </div>
                    <p className="text-xs text-gray-700 mb-1">
                      <span className="font-medium">After Phase {(roadmap.learning_phases?.length || 3) - 1}</span>
                    </p>
                    <p className="text-xs text-gray-600">
                      Most skills acquired
                    </p>
                  </div>

                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="h-6 w-6 bg-slate-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold text-slate-700">3</span>
                      </div>
                      <h3 className="font-semibold text-xs text-gray-900">Mid-Level</h3>
                    </div>
                    <p className="text-xs text-gray-700 mb-1">
                      <span className="font-medium">After All Phases</span>
                    </p>
                    <p className="text-xs text-gray-600">
                      Comprehensive skillset
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Learning Phases */}
        <div className="mb-8">
          <div className="mb-6">
            <div className="flex items-center space-x-2 mb-1">
              <div className="h-8 w-8 bg-slate-800 rounded-lg flex items-center justify-center">
                <BookOpen className="h-4 w-4 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Detailed Learning Phases</h2>
                <p className="text-xs text-gray-500">Step-by-step progression with resources</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {roadmap.learning_phases && roadmap.learning_phases.map((phase: any, phaseIndex: number) => {
              const IconComponent = getCategoryIcon('phase');
              
              return (
                <div key={phase.phase} className="relative">
                  {/* Timeline Connector */}
                  {phaseIndex < roadmap.learning_phases.length - 1 && (
                    <div className="absolute left-6 top-full h-6 w-0.5 bg-gray-300 z-0"></div>
                  )}

                  <Card className="relative z-10 border border-gray-200 hover:shadow-md transition-shadow">
                    {/* Phase Header */}
                    <div className="bg-slate-800 p-5 text-white">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 flex-1">
                          <div className="h-12 w-12 bg-white/10 backdrop-blur-sm rounded-lg flex items-center justify-center border border-white/20">
                            <span className="text-2xl font-bold">{phase.phase}</span>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <h3 className="text-lg font-semibold">{phase.title}</h3>
                              <Badge className="bg-white/20 text-white border-white/20 backdrop-blur-sm text-xs px-2 py-0.5">
                                <Clock className="h-3 w-3 mr-1 inline" />
                                {phase.duration}
                              </Badge>
                            </div>
                            <p className="text-slate-200 text-sm leading-relaxed">{phase.description}</p>
                            {phase.prerequisites && phase.prerequisites.length > 0 && (
                              <div className="mt-2 flex items-center bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded inline-flex border border-white/10">
                                <CheckCircle className="h-3 w-3 mr-1.5" />
                                <span className="text-xs">Prerequisites: {phase.prerequisites.join(', ')}</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-300 mb-1">Phase {phase.phase} of {roadmap.learning_phases.length}</div>
                          <div className="h-1.5 w-24 bg-white/20 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-white rounded-full" 
                              style={{ width: `${(phase.phase / roadmap.learning_phases.length) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Skills Grid */}
                    <div className="p-5 bg-gray-50">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {phase.skills && phase.skills.map((skill: any, skillIndex: number) => {
                          const SkillIcon = getCategoryIcon(skill.category);
                          
                          return (
                            <Card key={skillIndex} className="p-4 border border-gray-200 hover:shadow-md transition-shadow bg-white">
                              <div className="space-y-3">
                                {/* Skill Header */}
                                <div className="flex items-start justify-between">
                                  <div className="flex items-start space-x-2 flex-1">
                                    <div className="h-8 w-8 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                      <SkillIcon className="h-4 w-4 text-slate-700" />
                                    </div>
                                    <div className="flex-1">
                                      <h4 className="font-semibold text-sm text-gray-900 leading-tight mb-1">{skill.skill}</h4>
                                      <Badge variant="outline" className="text-xs">{skill.category}</Badge>
                                    </div>
                                  </div>
                                  <Badge className={cn("text-xs font-medium ml-2", getDifficultyColor(skill.difficulty))}>
                                    {skill.difficulty}
                                  </Badge>
                                </div>

                                {/* Skill Type and Levels */}
                                <div className="space-y-2">
                                  {skill.skill_type && (
                                    <div className="flex items-center space-x-2">
                                      <Badge 
                                        className={cn(
                                          "text-xs",
                                          skill.skill_type === 'new' 
                                            ? "bg-slate-100 text-slate-700 border-slate-300" 
                                            : "bg-slate-200 text-slate-800 border-slate-400"
                                        )}
                                      >
                                        {skill.skill_type === 'new' ? 'New' : 'Upgrade'}
                                      </Badge>
                                      <div className="flex items-center text-xs text-gray-600">
                                        <Clock className="h-3 w-3 mr-1" />
                                        {skill.time_estimate}
                                      </div>
                                    </div>
                                  )}
                                  
                                  {skill.skill_type === 'upgrade' && skill.current_level && skill.target_level && (
                                    <div className="bg-slate-50 border border-slate-200 rounded p-2">
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="text-gray-600 font-medium">{skill.current_level}</span>
                                        <ArrowRight className="h-3 w-3 text-gray-400" />
                                        <span className="text-gray-900 font-semibold">{skill.target_level}</span>
                                      </div>
                                    </div>
                                  )}
                                  
                                  {skill.skill_type === 'new' && skill.target_level && (
                                    <div className="bg-slate-50 border border-slate-200 rounded p-2">
                                      <div className="text-xs">
                                        <span className="text-gray-600">Target: </span>
                                        <span className="text-gray-900 font-semibold">{skill.target_level}</span>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Gap Addressed */}
                                {skill.gap_addressed && (
                                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                                    <div className="flex items-start space-x-1.5">
                                      <AlertCircle className="h-3 w-3 text-slate-600 mt-0.5 flex-shrink-0" />
                                      <div>
                                        <span className="text-xs font-medium text-slate-700 block mb-0.5">Gap:</span>
                                        <span className="text-xs text-gray-600">{skill.gap_addressed}</span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Learning Path */}
                                <div className="border-t border-gray-100 pt-2">
                                  <h5 className="text-xs font-medium text-gray-700 mb-1.5">Learning Path:</h5>
                                  <p className="text-xs text-gray-600 leading-relaxed">{skill.learning_path}</p>
                                </div>

                                {/* Resources */}
                                {skill.resources && skill.resources.length > 0 && (
                                  <div className="border-t border-gray-100 pt-2">
                                    <h5 className="text-xs font-medium text-gray-700 mb-1.5 flex items-center">
                                      <ExternalLink className="h-3 w-3 mr-1" />
                                      Resources:
                                    </h5>
                                    <div className="space-y-1">
                                      {skill.resources.map((resource: string, idx: number) => (
                                        <div key={idx} className="flex items-start space-x-1.5 text-xs">
                                          <ChevronRight className="h-3 w-3 text-gray-400 mt-0.5 flex-shrink-0" />
                                          <span className="text-gray-600">{resource}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Unlocks */}
                                {skill.unlocks && skill.unlocks.length > 0 && (
                                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                                    <div className="flex items-start space-x-1.5">
                                      <ArrowRight className="h-3 w-3 text-slate-600 mt-0.5 flex-shrink-0" />
                                      <div>
                                        <span className="text-xs font-medium text-slate-700 block mb-0.5">Unlocks:</span>
                                        <span className="text-xs text-gray-600">{skill.unlocks.join(', ')}</span>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </Card>
                          );
                        })}
                      </div>

                      {/* Phase Project Ideas */}
                      <Card className="mt-4 bg-gray-50 border border-gray-200">
                        <div className="p-4">
                          <div className="flex items-center space-x-2 mb-3">
                            <Code className="h-4 w-4 text-slate-700" />
                            <h4 className="font-semibold text-sm text-gray-900">Suggested Projects for Phase {phase.phase}</h4>
                          </div>
                          <div className="space-y-2">
                            {phaseIndex === 0 && (
                              <>
                                <ProjectIdea 
                                  title="Personal Portfolio Website"
                                  description="Build a responsive portfolio to showcase your projects and skills"
                                />
                                <ProjectIdea 
                                  title="Task Management App"
                                  description="Create a todo list application with CRUD operations"
                                />
                                <ProjectIdea 
                                  title="Calculator or Converter Tool"
                                  description="Develop a functional calculator or unit converter"
                                />
                              </>
                            )}
                            {phaseIndex === 1 && (
                              <>
                                <ProjectIdea 
                                  title="Full-Stack Blog Platform"
                                  description="Build a blogging system with authentication and database"
                                />
                                <ProjectIdea 
                                  title="E-commerce Product Catalog"
                                  description="Create a product listing site with search and filters"
                                />
                                <ProjectIdea 
                                  title="REST API with Authentication"
                                  description="Develop a backend API with JWT authentication"
                                />
                              </>
                            )}
                            {phaseIndex >= 2 && (
                              <>
                                <ProjectIdea 
                                  title="Real-time Chat Application"
                                  description="Build a messaging app with WebSocket support"
                                />
                                <ProjectIdea 
                                  title="Analytics Dashboard"
                                  description="Create a data visualization dashboard with charts"
                                />
                                <ProjectIdea 
                                  title="Progressive Web App"
                                  description="Develop a mobile-responsive PWA with offline support"
                                />
                              </>
                            )}
                          </div>
                        </div>
                      </Card>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Actions */}
        <Card className="border border-gray-200 bg-gray-50">
          <div className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">Ready to Begin?</h3>
                <p className="text-xs text-gray-600">Update your profile and explore opportunities</p>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => router.push('/candidate/profile/skills')}
                  className="h-9 px-4 text-xs"
                >
                  <Target className="h-3 w-3 mr-1.5" />
                  Skills
                </Button>
                <Button
                  variant="outline"
                  onClick={() => router.push('/candidate/interested-jobs')}
                  className="h-9 px-4 text-xs"
                >
                  <Briefcase className="h-3 w-3 mr-1.5" />
                  Jobs
                </Button>
                <Button
                  onClick={() => router.push('/candidate/courses')}
                  className="bg-slate-800 hover:bg-slate-700 text-white h-9 px-4 text-xs"
                >
                  <BookOpen className="h-3 w-3 mr-1.5" />
                  Courses
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </main>
    </div>
  )
}

// Helper component for project ideas
function ProjectIdea({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex items-start space-x-2 p-2.5 bg-white rounded border border-gray-200 hover:border-gray-300 transition-colors">
      <ChevronRight className="h-3 w-3 text-gray-400 mt-0.5 flex-shrink-0" />
      <div>
        <h5 className="font-medium text-xs text-gray-900">{title}</h5>
        <p className="text-xs text-gray-600 mt-0.5">{description}</p>
      </div>
    </div>
  )
}

