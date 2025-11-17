"use client"

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Calendar } from '@/components/ui/calendar'
import { Calendar as CalendarIcon, Clock, Send, Video, Check } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'

interface InterviewSchedulerCardProps {
  candidateName: string
  jobTitle: string
  onSchedule: (dateTime: Date) => void
  onJoinMeeting: () => void
  isScheduling: boolean
  hasScheduledInterview: boolean
  scheduledDateTime?: Date
  meetingLink?: string
}

export function InterviewSchedulerCard({
  candidateName,
  jobTitle,
  onSchedule,
  onJoinMeeting,
  isScheduling,
  hasScheduledInterview,
  scheduledDateTime,
  meetingLink,
}: InterviewSchedulerCardProps) {
  const [date, setDate] = useState<Date | undefined>(scheduledDateTime || new Date())
  const [time, setTime] = useState<string>(scheduledDateTime ? format(scheduledDateTime, 'HH:mm') : '10:00')

  const handleScheduleClick = () => {
    if (date && time) {
      const [hours, minutes] = time.split(':').map(Number)
      const combinedDateTime = new Date(date)
      combinedDateTime.setHours(hours, minutes)
      onSchedule(combinedDateTime)
    }
  }

  return (
    <Card className="w-full shadow-lg border-0 bg-gradient-to-br from-white to-gray-50">
      <CardHeader className="bg-gradient-to-r from-[#633ff3] to-[#7c5aff] rounded-t-xl pb-6">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Interview Scheduler
            </CardTitle>
            <p className="text-xs text-white/80 mt-1">
              Schedule meeting with {candidateName}
            </p>
          </div>
          {hasScheduledInterview && (
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
              <Check className="h-5 w-5 text-white" />
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-5">
        {/* Position Badge */}
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
          <Label className="text-xs font-medium text-purple-700 uppercase tracking-wide">
            Position
          </Label>
          <p className="text-sm font-semibold text-purple-900 mt-1">{jobTitle}</p>
        </div>

        {/* Status Indicator */}
        {hasScheduledInterview && scheduledDateTime && (
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-300 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-bold text-green-800 uppercase tracking-wide">
                Interview Scheduled
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-green-900">
                📅 {format(scheduledDateTime, "EEEE, MMMM d, yyyy")}
              </p>
              <p className="text-sm font-semibold text-green-900">
                🕐 {format(scheduledDateTime, "h:mm a")}
              </p>
            </div>
          </div>
        )}

        {/* Date Selection */}
        <div className="space-y-2">
          <Label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[#633ff3]" />
            Select Date
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full justify-start text-left font-medium border-2 hover:border-[#633ff3] transition-all",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4 text-[#633ff3]" />
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 shadow-xl" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                initialFocus
                disabled={(day: Date) => day < new Date(new Date().setDate(new Date().getDate() - 1))}
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Time Selection */}
        <div className="space-y-2">
          <Label htmlFor="time" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#633ff3]" />
            Select Time
          </Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#633ff3]" />
            <Input
              id="time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="pl-10 border-2 hover:border-[#633ff3] focus:border-[#633ff3] transition-all font-medium"
            />
          </div>
        </div>

        {/* Info Message */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-xs text-blue-700 leading-relaxed">
            💡 The candidate will receive an email with a Jitsi video call link for the scheduled interview.
          </p>
        </div>
      </CardContent>

      <CardFooter className="p-6 pt-0">
        <div className="w-full space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Button 
              onClick={handleScheduleClick} 
              disabled={!date || !time || isScheduling}
              className={cn(
                "font-semibold transition-all transform hover:scale-105",
                hasScheduledInterview 
                  ? "bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700" 
                  : "bg-gradient-to-r from-[#633ff3] to-[#7c5aff] hover:from-[#532ff1] hover:to-[#633ff3]"
              )}
            >
              {isScheduling ? (
                <>
                  <Clock className="mr-2 h-4 w-4 animate-spin" />
                  {hasScheduledInterview ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  {hasScheduledInterview ? 'Reschedule' : 'Create Interview'}
                </>
              )}
            </Button>
            
            <Button 
              onClick={onJoinMeeting} 
              disabled={!hasScheduledInterview}
              className={cn(
                "font-semibold transition-all transform",
                hasScheduledInterview 
                  ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 hover:scale-105" 
                  : "bg-gray-200 text-gray-400 cursor-not-allowed"
              )}
            >
              <Video className="mr-2 h-4 w-4" />
              Join Meeting
            </Button>
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}
