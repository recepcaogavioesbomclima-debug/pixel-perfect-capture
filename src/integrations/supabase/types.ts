export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_events: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          data: Json | null
          id: string
          phone: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          phone: string
          reason?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          phone?: string
          reason?: string | null
        }
        Relationships: []
      }
      automation_executions: {
        Row: {
          attempts: number
          automation_id: string
          completed_at: string | null
          created_at: string
          current_step: number
          follow_up_attempts: number
          follow_up_cancel_reason: string | null
          follow_up_cancelled_at: string | null
          follow_up_started_at: string | null
          id: string
          last_error: string | null
          lead_id: string | null
          next_run_at: string
          paused_at: string | null
          pending_reply_at: string | null
          phone: string
          replied: boolean
          started_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          automation_id: string
          completed_at?: string | null
          created_at?: string
          current_step?: number
          follow_up_attempts?: number
          follow_up_cancel_reason?: string | null
          follow_up_cancelled_at?: string | null
          follow_up_started_at?: string | null
          id?: string
          last_error?: string | null
          lead_id?: string | null
          next_run_at?: string
          paused_at?: string | null
          pending_reply_at?: string | null
          phone: string
          replied?: boolean
          started_at?: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          automation_id?: string
          completed_at?: string | null
          created_at?: string
          current_step?: number
          follow_up_attempts?: number
          follow_up_cancel_reason?: string | null
          follow_up_cancelled_at?: string | null
          follow_up_started_at?: string | null
          id?: string
          last_error?: string | null
          lead_id?: string | null
          next_run_at?: string
          paused_at?: string | null
          pending_reply_at?: string | null
          phone?: string
          replied?: boolean
          started_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_executions_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_executions_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_logs: {
        Row: {
          created_at: string
          data: Json | null
          event: string
          execution_id: string | null
          id: string
          status: string | null
          step_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: Json | null
          event: string
          execution_id?: string | null
          id?: string
          status?: string | null
          step_id?: string | null
        }
        Update: {
          created_at?: string
          data?: Json | null
          event?: string
          execution_id?: string | null
          id?: string
          status?: string | null
          step_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_logs_execution_id_fkey"
            columns: ["execution_id"]
            isOneToOne: false
            referencedRelation: "automation_executions"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_steps: {
        Row: {
          automation_id: string
          config: NonNullable<Json>
          created_at: string
          id: string
          order_index: number
          type: string
        }
        ComputedFields: never
        Insert: {
          automation_id: string
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          order_index: number
          type: string
        }
        Update: {
          automation_id?: string
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          order_index?: number
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_steps_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automations: {
        Row: {
          created_at: string
          id: string
          name: string
          status: string
          trigger: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          status?: string
          trigger?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          status?: string
          trigger?: string
          updated_at?: string
        }
        Relationships: []
      }
      business_info: {
        Row: {
          content: string
          fallback_reply: string
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          fallback_reply?: string
          id?: boolean
          updated_at?: string
        }
        Update: {
          content?: string
          fallback_reply?: string
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      contact_ai: {
        Row: {
          ai_state: string
          assigned_at: string | null
          assigned_name: string | null
          assigned_to: string | null
          last_reply_at: string | null
          pause_epoch: number
          pause_reason: string | null
          paused: boolean
          paused_at: string | null
          paused_by_name: string | null
          pending_reply_at: string | null
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_state?: string
          assigned_at?: string | null
          assigned_name?: string | null
          assigned_to?: string | null
          last_reply_at?: string | null
          pause_epoch?: number
          pause_reason?: string | null
          paused?: boolean
          paused_at?: string | null
          paused_by_name?: string | null
          pending_reply_at?: string | null
          phone: string
          updated_at?: string
        }
        Update: {
          ai_state?: string
          assigned_at?: string | null
          assigned_name?: string | null
          assigned_to?: string | null
          last_reply_at?: string | null
          pause_epoch?: number
          pause_reason?: string | null
          paused?: boolean
          paused_at?: string | null
          paused_by_name?: string | null
          pending_reply_at?: string | null
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_commercial: {
        Row: {
          converted: boolean
          manual_followup_at: string | null
          opt_out: boolean
          pending_task: boolean
          phone: string
          plan_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          converted?: boolean
          manual_followup_at?: string | null
          opt_out?: boolean
          pending_task?: boolean
          phone: string
          plan_name?: string | null
          updated_at?: string
        }
        Update: {
          converted?: boolean
          manual_followup_at?: string | null
          opt_out?: boolean
          pending_task?: boolean
          phone?: string
          plan_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      conversation_classifications: {
        Row: {
          automation_paused: boolean
          category: string
          classified_at: string
          confidence: number
          context: NonNullable<Json>
          id: string
          matched_keywords: string[]
          message_id: string | null
          needs_human: boolean
          phone: string
          priority: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          automation_paused: boolean
          category: string
          classified_at?: string
          confidence: number
          context?: NonNullable<Json>
          id?: string
          matched_keywords?: string[]
          message_id?: string | null
          needs_human: boolean
          phone: string
          priority: string
          reason: string
        }
        Update: {
          automation_paused?: boolean
          category?: string
          classified_at?: string
          confidence?: number
          context?: NonNullable<Json>
          id?: string
          matched_keywords?: string[]
          message_id?: string | null
          needs_human?: boolean
          phone?: string
          priority?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_classifications_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      evolution_config: {
        Row: {
          api_key: string
          api_url: string
          enabled: boolean
          id: boolean
          instance_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key?: string
          api_url?: string
          enabled?: boolean
          id?: boolean
          instance_name?: string
          updated_at?: string
        }
        Update: {
          api_key?: string
          api_url?: string
          enabled?: boolean
          id?: boolean
          instance_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      global_reply_settings: {
        Row: {
          context_messages: number
          enabled: boolean
          id: boolean
          min_interval_seconds: number
          reply_existing: boolean
          reply_new_leads: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          context_messages?: number
          enabled?: boolean
          id?: boolean
          min_interval_seconds?: number
          reply_existing?: boolean
          reply_new_leads?: boolean
          updated_at?: string
        }
        Update: {
          context_messages?: number
          enabled?: boolean
          id?: boolean
          min_interval_seconds?: number
          reply_existing?: boolean
          reply_new_leads?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      handoff_log: {
        Row: {
          action: string
          created_at: string
          id: string
          phone: string
          user_id: string
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          phone: string
          user_id: string
          user_name?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          phone?: string
          user_id?: string
          user_name?: string | null
        }
        Relationships: []
      }
      inbound_alerts: {
        Row: {
          category: string | null
          contact_name: string | null
          id: string
          message_id: string
          phone: string
          preview: string | null
          priority: string | null
          reason: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          contact_name?: string | null
          id?: string
          message_id: string
          phone: string
          preview?: string | null
          priority?: string | null
          reason?: string | null
          received_at?: string
        }
        Update: {
          category?: string | null
          contact_name?: string | null
          id?: string
          message_id?: string
          phone?: string
          preview?: string | null
          priority?: string | null
          reason?: string | null
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inbound_alerts_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      intent_responses: {
        Row: {
          active: boolean
          alternatives: string[]
          created_at: string
          examples: string
          id: string
          intent: string
          priority: number
          response: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          alternatives?: string[]
          created_at?: string
          examples?: string
          id?: string
          intent: string
          priority?: number
          response?: string
        }
        Update: {
          active?: boolean
          alternatives?: string[]
          created_at?: string
          examples?: string
          id?: string
          intent?: string
          priority?: number
          response?: string
        }
        Relationships: []
      }
      interest_settings: {
        Row: {
          context_messages: number
          hot_threshold: number
          id: boolean
          trend_min_delta: number
          trend_window: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          context_messages?: number
          hot_threshold?: number
          id?: boolean
          trend_min_delta?: number
          trend_window?: number
          updated_at?: string
        }
        Update: {
          context_messages?: number
          hot_threshold?: number
          id?: boolean
          trend_min_delta?: number
          trend_window?: number
          updated_at?: string
        }
        Relationships: []
      }
      lead_interest: {
        Row: {
          analyzed_at: string | null
          chat_id: string | null
          confidence: number | null
          hot: boolean
          intent: string
          last_error: string | null
          last_message_id: string | null
          lead_id: string | null
          level: string
          logic_version: string
          objection: string | null
          pending_at: string | null
          phone: string
          previous_level: string | null
          previous_score: number | null
          reasons: NonNullable<Json>
          score: number
          trend: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analyzed_at?: string | null
          chat_id?: string | null
          confidence?: number | null
          hot?: boolean
          intent?: string
          last_error?: string | null
          last_message_id?: string | null
          lead_id?: string | null
          level?: string
          logic_version?: string
          objection?: string | null
          pending_at?: string | null
          phone: string
          previous_level?: string | null
          previous_score?: number | null
          reasons?: NonNullable<Json>
          score?: number
          trend?: string
          updated_at?: string
        }
        Update: {
          analyzed_at?: string | null
          chat_id?: string | null
          confidence?: number | null
          hot?: boolean
          intent?: string
          last_error?: string | null
          last_message_id?: string | null
          lead_id?: string | null
          level?: string
          logic_version?: string
          objection?: string | null
          pending_at?: string | null
          phone?: string
          previous_level?: string | null
          previous_score?: number | null
          reasons?: NonNullable<Json>
          score?: number
          trend?: string
          updated_at?: string
        }
        Relationships: []
      }
      lead_interest_history: {
        Row: {
          confidence: number | null
          created_at: string
          hot: boolean
          id: string
          intent: string
          level: string
          logic_version: string
          objection: string | null
          phone: string
          previous_level: string | null
          previous_score: number | null
          reason: string | null
          reasons: NonNullable<Json>
          score: number
          source_message_id: string | null
          trend: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string
          hot?: boolean
          id?: string
          intent: string
          level: string
          logic_version?: string
          objection?: string | null
          phone: string
          previous_level?: string | null
          previous_score?: number | null
          reason?: string | null
          reasons?: NonNullable<Json>
          score: number
          source_message_id?: string | null
          trend?: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          hot?: boolean
          id?: string
          intent?: string
          level?: string
          logic_version?: string
          objection?: string | null
          phone?: string
          previous_level?: string | null
          previous_score?: number | null
          reason?: string | null
          reasons?: NonNullable<Json>
          score?: number
          source_message_id?: string | null
          trend?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          created_at: string
          id: string
          name: string | null
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string | null
          phone: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string | null
          phone?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          author: string | null
          automation_id: string | null
          category: string | null
          chat_id: string | null
          classification_confidence: number | null
          classification_reason: string | null
          contact_name: string | null
          content: string | null
          created_at: string
          direction: string
          error: string | null
          execution_id: string | null
          id: string
          idempotency_key: string | null
          is_complaint: boolean
          is_interested: boolean
          matched_keywords: string[]
          needs_human: boolean
          phone: string
          priority: string | null
          provider_message_id: string | null
          read_at: string | null
          responded_to_automation: boolean
          sender: string | null
          status: string
          type: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          automation_id?: string | null
          category?: string | null
          chat_id?: string | null
          classification_confidence?: number | null
          classification_reason?: string | null
          contact_name?: string | null
          content?: string | null
          created_at?: string
          direction: string
          error?: string | null
          execution_id?: string | null
          id?: string
          idempotency_key?: string | null
          is_complaint?: boolean
          is_interested?: boolean
          matched_keywords?: string[]
          needs_human?: boolean
          phone: string
          priority?: string | null
          provider_message_id?: string | null
          read_at?: string | null
          responded_to_automation?: boolean
          sender?: string | null
          status?: string
          type?: string
        }
        Update: {
          author?: string | null
          automation_id?: string | null
          category?: string | null
          chat_id?: string | null
          classification_confidence?: number | null
          classification_reason?: string | null
          contact_name?: string | null
          content?: string | null
          created_at?: string
          direction?: string
          error?: string | null
          execution_id?: string | null
          id?: string
          idempotency_key?: string | null
          is_complaint?: boolean
          is_interested?: boolean
          matched_keywords?: string[]
          needs_human?: boolean
          phone?: string
          priority?: string | null
          provider_message_id?: string | null
          read_at?: string | null
          responded_to_automation?: boolean
          sender?: string | null
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      reactivation_audit: {
        Row: {
          action: string
          actor: string | null
          campaign_id: string | null
          created_at: string
          data: Json | null
          id: string
          item_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          campaign_id?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          item_id?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          campaign_id?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reactivation_audit_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "reactivation_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reactivation_audit_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "reactivation_items"
            referencedColumns: ["id"]
          },
        ]
      }
      reactivation_campaigns: {
        Row: {
          authorized_at: string | null
          authorized_by: string | null
          created_at: string
          created_by: string
          id: string
          interval_seconds: number
          lease_token: string | null
          lease_until: string | null
          next_at: string
          pause_reason: string | null
          reference_date: string
          status: string
        }
        ComputedFields: never
        Insert: {
          authorized_at?: string | null
          authorized_by?: string | null
          created_at?: string
          created_by: string
          id?: string
          interval_seconds?: number
          lease_token?: string | null
          lease_until?: string | null
          next_at?: string
          pause_reason?: string | null
          reference_date: string
          status?: string
        }
        Update: {
          authorized_at?: string | null
          authorized_by?: string | null
          created_at?: string
          created_by?: string
          id?: string
          interval_seconds?: number
          lease_token?: string | null
          lease_until?: string | null
          next_at?: string
          pause_reason?: string | null
          reference_date?: string
          status?: string
        }
        Relationships: []
      }
      reactivation_deliveries: {
        Row: {
          item_id: string
          phone: string
          reserved_at: string
          sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          item_id: string
          phone: string
          reserved_at?: string
          sent_at?: string | null
        }
        Update: {
          item_id?: string
          phone?: string
          reserved_at?: string
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reactivation_deliveries_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "reactivation_items"
            referencedColumns: ["id"]
          },
        ]
      }
      reactivation_items: {
        Row: {
          analyzed_at: string | null
          campaign_id: string
          confidence: number | null
          decision: string
          error: string | null
          evidence: NonNullable<Json>
          id: string
          last_message_id: string | null
          message: string | null
          name: string | null
          phone: string
          provider_message_id: string | null
          reason: string | null
          review_action: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sent_at: string | null
          snapshot: NonNullable<Json>
          stage: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          analyzed_at?: string | null
          campaign_id: string
          confidence?: number | null
          decision?: string
          error?: string | null
          evidence?: NonNullable<Json>
          id?: string
          last_message_id?: string | null
          message?: string | null
          name?: string | null
          phone: string
          provider_message_id?: string | null
          reason?: string | null
          review_action?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sent_at?: string | null
          snapshot?: NonNullable<Json>
          stage?: string | null
          status?: string
        }
        Update: {
          analyzed_at?: string | null
          campaign_id?: string
          confidence?: number | null
          decision?: string
          error?: string | null
          evidence?: NonNullable<Json>
          id?: string
          last_message_id?: string | null
          message?: string | null
          name?: string | null
          phone?: string
          provider_message_id?: string | null
          reason?: string | null
          review_action?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sent_at?: string | null
          snapshot?: NonNullable<Json>
          stage?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reactivation_items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "reactivation_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      send_window: {
        Row: {
          days: number[]
          end_hour: number
          id: boolean
          start_hour: number
          tz_offset_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          days?: number[]
          end_hour?: number
          id?: boolean
          start_hour?: number
          tz_offset_minutes?: number
          updated_at?: string
        }
        Update: {
          days?: number[]
          end_hour?: number
          id?: boolean
          start_hour?: number
          tz_offset_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      sla_cycles: {
        Row: {
          alert_level: number
          attendant_at_start: string | null
          close_reason: string | null
          created_at: string
          deadline_s: number
          final_status: string | null
          first_auto_reply_at: string | null
          first_message_id: string
          human_reply_at: string | null
          human_reply_by: string | null
          id: string
          in_count: number
          kind: string
          last_in_at: string
          lead_id: string | null
          phone: string
          priority: boolean
          started_at: string
          status: string
          updated_at: string
          wait_s: number | null
        }
        ComputedFields: never
        Insert: {
          alert_level?: number
          attendant_at_start?: string | null
          close_reason?: string | null
          created_at?: string
          deadline_s: number
          final_status?: string | null
          first_auto_reply_at?: string | null
          first_message_id: string
          human_reply_at?: string | null
          human_reply_by?: string | null
          id?: string
          in_count?: number
          kind?: string
          last_in_at: string
          lead_id?: string | null
          phone: string
          priority?: boolean
          started_at: string
          status?: string
          updated_at?: string
          wait_s?: number | null
        }
        Update: {
          alert_level?: number
          attendant_at_start?: string | null
          close_reason?: string | null
          created_at?: string
          deadline_s?: number
          final_status?: string | null
          first_auto_reply_at?: string | null
          first_message_id?: string
          human_reply_at?: string | null
          human_reply_by?: string | null
          id?: string
          in_count?: number
          kind?: string
          last_in_at?: string
          lead_id?: string | null
          phone?: string
          priority?: boolean
          started_at?: string
          status?: string
          updated_at?: string
          wait_s?: number | null
        }
        Relationships: []
      }
      sla_events: {
        Row: {
          created_at: string
          cycle_id: string
          data: NonNullable<Json>
          event: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cycle_id: string
          data?: NonNullable<Json>
          event: string
          id?: string
          phone: string
        }
        Update: {
          created_at?: string
          cycle_id?: string
          data?: NonNullable<Json>
          event?: string
          id?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "sla_events_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "sla_cycles"
            referencedColumns: ["id"]
          },
        ]
      }
      sla_settings: {
        Row: {
          alerts_enabled: boolean
          attendant_targets: NonNullable<Json>
          biz_days: number[]
          biz_end_hour: number
          biz_start_hour: number
          continuous: boolean
          critical_mult: number
          first_response_s: number
          id: boolean
          ongoing_s: number
          priority_s: number
          target_pct: number
          tz_offset_minutes: number
          updated_at: string
          warn_pct: number
        }
        ComputedFields: never
        Insert: {
          alerts_enabled?: boolean
          attendant_targets?: NonNullable<Json>
          biz_days?: number[]
          biz_end_hour?: number
          biz_start_hour?: number
          continuous?: boolean
          critical_mult?: number
          first_response_s?: number
          id?: boolean
          ongoing_s?: number
          priority_s?: number
          target_pct?: number
          tz_offset_minutes?: number
          updated_at?: string
          warn_pct?: number
        }
        Update: {
          alerts_enabled?: boolean
          attendant_targets?: NonNullable<Json>
          biz_days?: number[]
          biz_end_hour?: number
          biz_start_hour?: number
          continuous?: boolean
          critical_mult?: number
          first_response_s?: number
          id?: boolean
          ongoing_s?: number
          priority_s?: number
          target_pct?: number
          tz_offset_minutes?: number
          updated_at?: string
          warn_pct?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          created_at: string
          event_type: string | null
          id: string
          payload: Json | null
          processed_at: string | null
          provider_event_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type?: string | null
          id?: string
          payload?: Json | null
          processed_at?: string | null
          provider_event_id: string
        }
        Update: {
          created_at?: string
          event_type?: string | null
          id?: string
          payload?: Json | null
          processed_at?: string | null
          provider_event_id?: string
        }
        Relationships: []
      }
      whatsapp_sessions: {
        Row: {
          channel_id: string | null
          connected_number: string | null
          created_at: string
          id: string
          last_error: string | null
          provider: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel_id?: string | null
          connected_number?: string | null
          created_at?: string
          id?: string
          last_error?: string | null
          provider?: string
          status?: string
          updated_at?: string
        }
        Update: {
          channel_id?: string | null
          connected_number?: string | null
          created_at?: string
          id?: string
          last_error?: string | null
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      worker_auth: {
        Row: {
          id: boolean
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          token: string
        }
        Update: {
          id?: boolean
          token?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ai_pause: {
        Args: { _kind: string; _phone: string; _reason: string }
        Returns: {
          ai_state: string
          changed: boolean
          paused_at: string
          paused_by_name: string
        }[]
      }
      ai_reactivate: { Args: { _phone: string }; Returns: boolean }
      claim_conversation: {
        Args: { _name: string; _phone: string }
        Returns: {
          assigned_at: string
          assigned_name: string
          assigned_to: string
          ok: boolean
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      inbox_conversation_messages: {
        Args: {
          _before_at?: string
          _before_id?: string
          _limit?: number
          _phone: string
        }
        Returns: Json[]
      }
      inbox_conversation_summaries: {
        Args: { _limit?: number; _offset?: number }
        Returns: Json[]
      }
      reactivation_block: {
        Args: { _last?: string; _phone: string }
        Returns: string
      }
      reactivation_claim: {
        Args: { _token: string }
        Returns: {
          authorized_at: string | null
          authorized_by: string | null
          created_at: string
          created_by: string
          id: string
          interval_seconds: number
          lease_token: string | null
          lease_until: string | null
          next_at: string
          pause_reason: string | null
          reference_date: string
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "reactivation_campaigns"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      reactivation_control: {
        Args: { _action: string; _id: string }
        Returns: boolean
      }
      reactivation_create: {
        Args: { _date: string; _interval: number }
        Returns: string
      }
      reactivation_reserve: {
        Args: { _item: string; _token: string }
        Returns: string
      }
      reactivation_review: {
        Args: { _item: string; _message: string; _send: boolean }
        Returns: boolean
      }
      release_conversation: { Args: { _phone: string }; Returns: boolean }
      sla_close: { Args: { _phone: string; _reason: string }; Returns: boolean }
      sla_elapsed: { Args: { _from: string; _to: string }; Returns: number }
      sla_tick: { Args: Record<PropertyKey, never>; Returns: number }
    }
    Enums: {
      app_role: "admin" | "attendant"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "attendant"],
    },
  },
} as const
