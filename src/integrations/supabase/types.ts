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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      access_users: {
        Row: {
          created_at: string
          id: string
          name: string
          role_label: string
          scope: string[]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          role_label: string
          scope?: string[]
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          role_label?: string
          scope?: string[]
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      actions: {
        Row: {
          completed_at: string | null
          created_at: string
          detail: string | null
          due_on: string | null
          id: string
          org_node_id: string | null
          owner: string | null
          person_id: string | null
          priority: string
          role_id: string | null
          source_key: string | null
          source_kind: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          detail?: string | null
          due_on?: string | null
          id?: string
          org_node_id?: string | null
          owner?: string | null
          person_id?: string | null
          priority?: string
          role_id?: string | null
          source_key?: string | null
          source_kind?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          detail?: string | null
          due_on?: string | null
          id?: string
          org_node_id?: string | null
          owner?: string | null
          person_id?: string | null
          priority?: string
          role_id?: string | null
          source_key?: string | null
          source_kind?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "actions_org_node_id_fkey"
            columns: ["org_node_id"]
            isOneToOne: false
            referencedRelation: "org_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "actions_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "actions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          token_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          token_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          token_hash?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      app_users: {
        Row: {
          created_at: string
          email: string
          id: string
          last_login_at: string | null
          must_change_password: boolean
          name: string
          password_hash: string
          role: string
          scope_node_ids: string[]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          last_login_at?: string | null
          must_change_password?: boolean
          name: string
          password_hash: string
          role?: string
          scope_node_ids?: string[]
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          last_login_at?: string | null
          must_change_password?: boolean
          name?: string
          password_hash?: string
          role?: string
          scope_node_ids?: string[]
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor: string
          created_at: string
          detail: string | null
          entity: string | null
          id: string
          person_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string
          created_at?: string
          detail?: string | null
          entity?: string | null
          id?: string
          person_id?: string | null
        }
        Update: {
          action?: string
          actor?: string
          created_at?: string
          detail?: string | null
          entity?: string | null
          id?: string
          person_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      candidate_events: {
        Row: {
          actor: string | null
          candidate_id: string
          created_at: string
          happened_on: string
          id: string
          interviewer: string | null
          kind: string
          note: string | null
          outcome: string | null
          stage: string | null
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          candidate_id: string
          created_at?: string
          happened_on?: string
          id?: string
          interviewer?: string | null
          kind?: string
          note?: string | null
          outcome?: string | null
          stage?: string | null
        }
        Update: {
          actor?: string | null
          candidate_id?: string
          created_at?: string
          happened_on?: string
          id?: string
          interviewer?: string | null
          kind?: string
          note?: string | null
          outcome?: string | null
          stage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidate_events_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      candidates: {
        Row: {
          ai_analyzed_at: string | null
          ai_education: number | null
          ai_experience: number | null
          ai_jd_fit: number | null
          ai_publications: number | null
          ai_reasons: string | null
          ai_score: number | null
          ai_skills: number | null
          ai_summary: string | null
          contract_type: string | null
          created_at: string
          current_company: string | null
          current_title: string | null
          cv_text: string | null
          cv_url: string | null
          datalink_stage: string | null
          datalink_updated_at: string | null
          email: string | null
          id: string
          linkedin_url: string | null
          location: string | null
          name: string
          next_step: string | null
          next_step_on: string | null
          notes: string | null
          offer_request_id: string | null
          onboarding_on: string | null
          outcome: string
          person_id: string | null
          phone: string | null
          priority: string
          rating: number | null
          recruiter: string | null
          role_id: string
          source: string | null
          stage: string | null
          teamtailor_application_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_analyzed_at?: string | null
          ai_education?: number | null
          ai_experience?: number | null
          ai_jd_fit?: number | null
          ai_publications?: number | null
          ai_reasons?: string | null
          ai_score?: number | null
          ai_skills?: number | null
          ai_summary?: string | null
          contract_type?: string | null
          created_at?: string
          current_company?: string | null
          current_title?: string | null
          cv_text?: string | null
          cv_url?: string | null
          datalink_stage?: string | null
          datalink_updated_at?: string | null
          email?: string | null
          id?: string
          linkedin_url?: string | null
          location?: string | null
          name: string
          next_step?: string | null
          next_step_on?: string | null
          notes?: string | null
          offer_request_id?: string | null
          onboarding_on?: string | null
          outcome?: string
          person_id?: string | null
          phone?: string | null
          priority?: string
          rating?: number | null
          recruiter?: string | null
          role_id: string
          source?: string | null
          stage?: string | null
          teamtailor_application_id?: string | null
          updated_at?: string
        }
        Update: {
          ai_analyzed_at?: string | null
          ai_education?: number | null
          ai_experience?: number | null
          ai_jd_fit?: number | null
          ai_publications?: number | null
          ai_reasons?: string | null
          ai_score?: number | null
          ai_skills?: number | null
          ai_summary?: string | null
          contract_type?: string | null
          created_at?: string
          current_company?: string | null
          current_title?: string | null
          cv_text?: string | null
          cv_url?: string | null
          datalink_stage?: string | null
          datalink_updated_at?: string | null
          email?: string | null
          id?: string
          linkedin_url?: string | null
          location?: string | null
          name?: string
          next_step?: string | null
          next_step_on?: string | null
          notes?: string | null
          offer_request_id?: string | null
          onboarding_on?: string | null
          outcome?: string
          person_id?: string | null
          phone?: string | null
          priority?: string
          rating?: number | null
          recruiter?: string | null
          role_id?: string
          source?: string | null
          stage?: string | null
          teamtailor_application_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidates_offer_request_id_fkey"
            columns: ["offer_request_id"]
            isOneToOne: false
            referencedRelation: "offer_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidates_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidates_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      capability_snapshots: {
        Row: {
          activities_90d: number
          blank_caps: number
          coverage_rate: number
          covered_caps: number
          created_at: string
          id: string
          onboard_people: number
          scope_node_id: string | null
          single_caps: number
          taken_on: string
          target_seats: number
          total_caps: number
        }
        ComputedFields: never
        Insert: {
          activities_90d?: number
          blank_caps?: number
          coverage_rate?: number
          covered_caps?: number
          created_at?: string
          id?: string
          onboard_people?: number
          scope_node_id?: string | null
          single_caps?: number
          taken_on?: string
          target_seats?: number
          total_caps?: number
        }
        Update: {
          activities_90d?: number
          blank_caps?: number
          coverage_rate?: number
          covered_caps?: number
          created_at?: string
          id?: string
          onboard_people?: number
          scope_node_id?: string | null
          single_caps?: number
          taken_on?: string
          target_seats?: number
          total_caps?: number
        }
        Relationships: [
          {
            foreignKeyName: "capability_snapshots_scope_node_id_fkey"
            columns: ["scope_node_id"]
            isOneToOne: false
            referencedRelation: "org_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      config_items: {
        Row: {
          active: boolean
          category: string
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      directions: {
        Row: {
          archived: boolean
          created_at: string
          description: string | null
          id: string
          org_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          description?: string | null
          id?: string
          org_id: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          description?: string | null
          id?: string
          org_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "directions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_request_events: {
        Row: {
          actor_name: string
          actor_user_id: string
          changes: NonNullable<Json>
          created_at: string
          from_state: string | null
          id: string
          kind: string
          note: string | null
          offer_id: string
          revision: number
          round: number
          terms_snapshot: NonNullable<Json>
          to_state: string | null
        }
        ComputedFields: never
        Insert: {
          actor_name: string
          actor_user_id: string
          changes?: NonNullable<Json>
          created_at?: string
          from_state?: string | null
          id?: string
          kind: string
          note?: string | null
          offer_id: string
          revision: number
          round: number
          terms_snapshot?: NonNullable<Json>
          to_state?: string | null
        }
        Update: {
          actor_name?: string
          actor_user_id?: string
          changes?: NonNullable<Json>
          created_at?: string
          from_state?: string | null
          id?: string
          kind?: string
          note?: string | null
          offer_id?: string
          revision?: number
          round?: number
          terms_snapshot?: NonNullable<Json>
          to_state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "offer_request_events_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offer_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_requests: {
        Row: {
          archived: boolean
          archived_at: string | null
          candidate_id: string
          created_at: string
          datalink_approver: string | null
          datalink_error: string | null
          datalink_id: string | null
          datalink_status: string | null
          datalink_submitted_at: string | null
          datalink_synced_at: string | null
          hiring_manager_user_id: string | null
          hrd_user_id: string | null
          id: string
          lab_director_user_id: string | null
          lab_id: string | null
          org_node_id: string | null
          recruiter_user_id: string
          revision: number
          role_id: string
          round: number
          state: string
          terms: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          archived_at?: string | null
          candidate_id: string
          created_at?: string
          datalink_approver?: string | null
          datalink_error?: string | null
          datalink_id?: string | null
          datalink_status?: string | null
          datalink_submitted_at?: string | null
          datalink_synced_at?: string | null
          hiring_manager_user_id?: string | null
          hrd_user_id?: string | null
          id?: string
          lab_director_user_id?: string | null
          lab_id?: string | null
          org_node_id?: string | null
          recruiter_user_id: string
          revision?: number
          role_id: string
          round?: number
          state?: string
          terms?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          archived?: boolean
          archived_at?: string | null
          candidate_id?: string
          created_at?: string
          datalink_approver?: string | null
          datalink_error?: string | null
          datalink_id?: string | null
          datalink_status?: string | null
          datalink_submitted_at?: string | null
          datalink_synced_at?: string | null
          hiring_manager_user_id?: string | null
          hrd_user_id?: string | null
          id?: string
          lab_director_user_id?: string | null
          lab_id?: string | null
          org_node_id?: string | null
          recruiter_user_id?: string
          revision?: number
          role_id?: string
          round?: number
          state?: string
          terms?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_requests_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: true
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_requests_hiring_manager_user_id_fkey"
            columns: ["hiring_manager_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_requests_hrd_user_id_fkey"
            columns: ["hrd_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_requests_lab_director_user_id_fkey"
            columns: ["lab_director_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_requests_lab_id_fkey"
            columns: ["lab_id"]
            isOneToOne: false
            referencedRelation: "org_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_requests_org_node_id_fkey"
            columns: ["org_node_id"]
            isOneToOne: false
            referencedRelation: "org_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_requests_recruiter_user_id_fkey"
            columns: ["recruiter_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_requests_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      org_activities: {
        Row: {
          capability_tags: string[]
          created_at: string
          direction_id: string | null
          duration_minutes: number | null
          happened_on: string
          host: string | null
          id: string
          kind: string
          link: string | null
          note: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capability_tags?: string[]
          created_at?: string
          direction_id?: string | null
          duration_minutes?: number | null
          happened_on?: string
          host?: string | null
          id?: string
          kind?: string
          link?: string | null
          note?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          capability_tags?: string[]
          created_at?: string
          direction_id?: string | null
          duration_minutes?: number | null
          happened_on?: string
          host?: string | null
          id?: string
          kind?: string
          link?: string | null
          note?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_activities_direction_id_fkey"
            columns: ["direction_id"]
            isOneToOne: false
            referencedRelation: "directions"
            referencedColumns: ["id"]
          },
        ]
      }
      org_activity_participants: {
        Row: {
          activity_id: string
          created_at: string
          id: string
          person_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          created_at?: string
          id?: string
          person_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          id?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_activity_participants_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "org_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_activity_participants_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      org_nodes: {
        Row: {
          archived: boolean
          created_at: string
          id: string
          mission: string | null
          name: string
          parent_id: string | null
          sort_order: number
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          id: string
          mission?: string | null
          name: string
          parent_id?: string | null
          sort_order?: number
          type?: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          id?: string
          mission?: string | null
          name?: string
          parent_id?: string | null
          sort_order?: number
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_nodes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "org_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      orgs: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          tagline: string | null
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          tagline?: string | null
          tags?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          tagline?: string | null
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      people: {
        Row: {
          address: string | null
          appointed_role_title: string | null
          approved_offer_id: string | null
          archived: boolean
          archived_at: string | null
          assessed_at: string | null
          assessed_by: string | null
          assessed_skills: NonNullable<Json>
          attrition_risk: string
          company_email: string | null
          contract_duration_months: number | null
          contract_end_on: string | null
          contract_type: string | null
          created_at: string
          fixed_term: boolean
          hire_date: string | null
          id: string
          importance: string
          is_leader: boolean
          is_plr: boolean
          level: number | null
          location: string | null
          name: string
          note: string | null
          offer_title: string | null
          org_id: string
          org_node_id: string | null
          performance: string | null
          personal_email: string | null
          prior_experience: string[]
          project_code: string | null
          readiness: string
          role_id: string | null
          role_transition_on: string | null
          staff_id: string | null
          status: string
          supervisor_id: string | null
          tags: string[]
          tenure_months: number | null
          updated_at: string
          workload_pct: number | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          appointed_role_title?: string | null
          approved_offer_id?: string | null
          archived?: boolean
          archived_at?: string | null
          assessed_at?: string | null
          assessed_by?: string | null
          assessed_skills?: NonNullable<Json>
          attrition_risk?: string
          company_email?: string | null
          contract_duration_months?: number | null
          contract_end_on?: string | null
          contract_type?: string | null
          created_at?: string
          fixed_term?: boolean
          hire_date?: string | null
          id?: string
          importance?: string
          is_leader?: boolean
          is_plr?: boolean
          level?: number | null
          location?: string | null
          name: string
          note?: string | null
          offer_title?: string | null
          org_id: string
          org_node_id?: string | null
          performance?: string | null
          personal_email?: string | null
          prior_experience?: string[]
          project_code?: string | null
          readiness?: string
          role_id?: string | null
          role_transition_on?: string | null
          staff_id?: string | null
          status?: string
          supervisor_id?: string | null
          tags?: string[]
          tenure_months?: number | null
          updated_at?: string
          workload_pct?: number | null
        }
        Update: {
          address?: string | null
          appointed_role_title?: string | null
          approved_offer_id?: string | null
          archived?: boolean
          archived_at?: string | null
          assessed_at?: string | null
          assessed_by?: string | null
          assessed_skills?: NonNullable<Json>
          attrition_risk?: string
          company_email?: string | null
          contract_duration_months?: number | null
          contract_end_on?: string | null
          contract_type?: string | null
          created_at?: string
          fixed_term?: boolean
          hire_date?: string | null
          id?: string
          importance?: string
          is_leader?: boolean
          is_plr?: boolean
          level?: number | null
          location?: string | null
          name?: string
          note?: string | null
          offer_title?: string | null
          org_id?: string
          org_node_id?: string | null
          performance?: string | null
          personal_email?: string | null
          prior_experience?: string[]
          project_code?: string | null
          readiness?: string
          role_id?: string | null
          role_transition_on?: string | null
          staff_id?: string | null
          status?: string
          supervisor_id?: string | null
          tags?: string[]
          tenure_months?: number | null
          updated_at?: string
          workload_pct?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "people_approved_offer_id_fkey"
            columns: ["approved_offer_id"]
            isOneToOne: false
            referencedRelation: "offer_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "people_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "orgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "people_org_node_id_fkey"
            columns: ["org_node_id"]
            isOneToOne: false
            referencedRelation: "org_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "people_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "people_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_records: {
        Row: {
          created_at: string
          highlights: string | null
          id: string
          improvements: string | null
          period: string
          person_id: string
          rating: string
          recorded_on: string
          reviewer: string | null
          summary: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          highlights?: string | null
          id?: string
          improvements?: string | null
          period: string
          person_id: string
          rating?: string
          recorded_on?: string
          reviewer?: string | null
          summary?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          highlights?: string | null
          id?: string
          improvements?: string | null
          period?: string
          person_id?: string
          rating?: string
          recorded_on?: string
          reviewer?: string | null
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_records_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      person_contracts: {
        Row: {
          created_at: string
          file_data: string
          file_name: string
          id: string
          mime_type: string | null
          person_id: string
          size_bytes: number
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_data: string
          file_name: string
          id?: string
          mime_type?: string | null
          person_id: string
          size_bytes?: number
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_data?: string
          file_name?: string
          id?: string
          mime_type?: string | null
          person_id?: string
          size_bytes?: number
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "person_contracts_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      person_lifecycle_events: {
        Row: {
          created_at: string
          detail: string | null
          effective_on: string
          event_type: string
          id: string
          person_id: string
          reason: string | null
          recorded_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          effective_on?: string
          event_type?: string
          id?: string
          person_id: string
          reason?: string | null
          recorded_by?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          effective_on?: string
          event_type?: string
          id?: string
          person_id?: string
          reason?: string | null
          recorded_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "person_lifecycle_events_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      person_milestones: {
        Row: {
          created_at: string
          detail: string | null
          effective_on: string
          from_level: number | null
          id: string
          issuer: string | null
          kind: string
          person_id: string
          title: string
          to_level: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          effective_on?: string
          from_level?: number | null
          id?: string
          issuer?: string | null
          kind?: string
          person_id: string
          title: string
          to_level?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          effective_on?: string
          from_level?: number | null
          id?: string
          issuer?: string | null
          kind?: string
          person_id?: string
          title?: string
          to_level?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "person_milestones_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      person_role_fit: {
        Row: {
          beyond_jd_contributions: NonNullable<Json>
          created_at: string
          fit_score: number
          gaps: string[]
          id: string
          model: string | null
          person_id: string
          recommendation: string | null
          role_id: string
          source: string
          strengths: string[]
          summary: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          beyond_jd_contributions?: NonNullable<Json>
          created_at?: string
          fit_score?: number
          gaps?: string[]
          id?: string
          model?: string | null
          person_id: string
          recommendation?: string | null
          role_id: string
          source?: string
          strengths?: string[]
          summary?: string | null
          updated_at?: string
        }
        Update: {
          beyond_jd_contributions?: NonNullable<Json>
          created_at?: string
          fit_score?: number
          gaps?: string[]
          id?: string
          model?: string | null
          person_id?: string
          recommendation?: string | null
          role_id?: string
          source?: string
          strengths?: string[]
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "person_role_fit_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "person_role_fit_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      reference_letters: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          closing_text: string | null
          created_at: string
          facts: NonNullable<Json>
          hr_note: string | null
          id: string
          intro_text: string
          person_id: string
          requested_by: string | null
          signature_mode: string
          status: string
          submitted_at: string | null
          submitted_by: string | null
          supervisor_person_id: string | null
          supervisor_signature: string
          supervisor_text: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          closing_text?: string | null
          created_at?: string
          facts?: NonNullable<Json>
          hr_note?: string | null
          id?: string
          intro_text?: string
          person_id: string
          requested_by?: string | null
          signature_mode?: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          supervisor_person_id?: string | null
          supervisor_signature?: string
          supervisor_text?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          closing_text?: string | null
          created_at?: string
          facts?: NonNullable<Json>
          hr_note?: string | null
          id?: string
          intro_text?: string
          person_id?: string
          requested_by?: string | null
          signature_mode?: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          supervisor_person_id?: string | null
          supervisor_signature?: string
          supervisor_text?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reference_letters_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reference_letters_supervisor_person_id_fkey"
            columns: ["supervisor_person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          approval_request: Json | null
          approval_status: string
          archived: boolean
          assessment_dimensions: string[]
          contract_type: string
          created_at: string
          criticality: string
          department: string | null
          description: string | null
          direction_id: string
          domains: string[]
          employment_mode: string | null
          expected_outcomes_12m: string[]
          expected_outcomes_6m: string[]
          experience: string[]
          id: string
          job_family: string | null
          job_title: string | null
          knowledge: string[]
          kpa: string | null
          leadership: string[]
          level_max: number
          level_min: number
          location: string | null
          org_node_id: string | null
          position_criticality: string | null
          position_status: string
          position_type: string | null
          recommended_action: string[]
          recruiter_person_id: string | null
          recruiting_archived: boolean
          recruiting_only: boolean
          replacement_difficulty: string | null
          requested_by: string | null
          seniority: string | null
          skills: NonNullable<Json>
          sort_order: number
          succession_required: boolean | null
          supervisor_person_id: string | null
          talent_scarcity: string | null
          target_count: number
          time_to_competence: string | null
          title: string
          updated_at: string
          visible_to_person_ids: string[]
        }
        ComputedFields: never
        Insert: {
          approval_request?: Json | null
          approval_status?: string
          archived?: boolean
          assessment_dimensions?: string[]
          contract_type?: string
          created_at?: string
          criticality?: string
          department?: string | null
          description?: string | null
          direction_id: string
          domains?: string[]
          employment_mode?: string | null
          expected_outcomes_12m?: string[]
          expected_outcomes_6m?: string[]
          experience?: string[]
          id?: string
          job_family?: string | null
          job_title?: string | null
          knowledge?: string[]
          kpa?: string | null
          leadership?: string[]
          level_max?: number
          level_min?: number
          location?: string | null
          org_node_id?: string | null
          position_criticality?: string | null
          position_status?: string
          position_type?: string | null
          recommended_action?: string[]
          recruiter_person_id?: string | null
          recruiting_archived?: boolean
          recruiting_only?: boolean
          replacement_difficulty?: string | null
          requested_by?: string | null
          seniority?: string | null
          skills?: NonNullable<Json>
          sort_order?: number
          succession_required?: boolean | null
          supervisor_person_id?: string | null
          talent_scarcity?: string | null
          target_count?: number
          time_to_competence?: string | null
          title: string
          updated_at?: string
          visible_to_person_ids?: string[]
        }
        Update: {
          approval_request?: Json | null
          approval_status?: string
          archived?: boolean
          assessment_dimensions?: string[]
          contract_type?: string
          created_at?: string
          criticality?: string
          department?: string | null
          description?: string | null
          direction_id?: string
          domains?: string[]
          employment_mode?: string | null
          expected_outcomes_12m?: string[]
          expected_outcomes_6m?: string[]
          experience?: string[]
          id?: string
          job_family?: string | null
          job_title?: string | null
          knowledge?: string[]
          kpa?: string | null
          leadership?: string[]
          level_max?: number
          level_min?: number
          location?: string | null
          org_node_id?: string | null
          position_criticality?: string | null
          position_status?: string
          position_type?: string | null
          recommended_action?: string[]
          recruiter_person_id?: string | null
          recruiting_archived?: boolean
          recruiting_only?: boolean
          replacement_difficulty?: string | null
          requested_by?: string | null
          seniority?: string | null
          skills?: NonNullable<Json>
          sort_order?: number
          succession_required?: boolean | null
          supervisor_person_id?: string | null
          talent_scarcity?: string | null
          target_count?: number
          time_to_competence?: string | null
          title?: string
          updated_at?: string
          visible_to_person_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "roles_direction_id_fkey"
            columns: ["direction_id"]
            isOneToOne: false
            referencedRelation: "directions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roles_org_node_id_fkey"
            columns: ["org_node_id"]
            isOneToOne: false
            referencedRelation: "org_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_pool: {
        Row: {
          ai_analyzed_at: string | null
          ai_breakdown: NonNullable<Json>
          ai_directions: NonNullable<Json>
          ai_role_matches: NonNullable<Json>
          ai_score: number | null
          ai_summary: string | null
          archived: boolean
          category: string | null
          contracted: boolean | null
          created_at: string
          created_by: string | null
          current_company: string | null
          current_title: string | null
          cv_file_base64: string | null
          cv_file_name: string | null
          cv_text: string | null
          cv_url: string | null
          education: string[]
          email: string | null
          google_scholar_url: string | null
          headline: string | null
          id: string
          linkedin_url: string | null
          location: string | null
          name: string
          notes: string | null
          personal_website_url: string | null
          phone: string | null
          previous_companies: string[]
          previous_roles: string[]
          source: string
          tags: string[]
          teamtailor_applied_jobs: string[]
          teamtailor_candidate_id: string | null
          tech_area: string | null
          tech_areas_secondary: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_analyzed_at?: string | null
          ai_breakdown?: NonNullable<Json>
          ai_directions?: NonNullable<Json>
          ai_role_matches?: NonNullable<Json>
          ai_score?: number | null
          ai_summary?: string | null
          archived?: boolean
          category?: string | null
          contracted?: boolean | null
          created_at?: string
          created_by?: string | null
          current_company?: string | null
          current_title?: string | null
          cv_file_base64?: string | null
          cv_file_name?: string | null
          cv_text?: string | null
          cv_url?: string | null
          education?: string[]
          email?: string | null
          google_scholar_url?: string | null
          headline?: string | null
          id?: string
          linkedin_url?: string | null
          location?: string | null
          name: string
          notes?: string | null
          personal_website_url?: string | null
          phone?: string | null
          previous_companies?: string[]
          previous_roles?: string[]
          source?: string
          tags?: string[]
          teamtailor_applied_jobs?: string[]
          teamtailor_candidate_id?: string | null
          tech_area?: string | null
          tech_areas_secondary?: string[]
          updated_at?: string
        }
        Update: {
          ai_analyzed_at?: string | null
          ai_breakdown?: NonNullable<Json>
          ai_directions?: NonNullable<Json>
          ai_role_matches?: NonNullable<Json>
          ai_score?: number | null
          ai_summary?: string | null
          archived?: boolean
          category?: string | null
          contracted?: boolean | null
          created_at?: string
          created_by?: string | null
          current_company?: string | null
          current_title?: string | null
          cv_file_base64?: string | null
          cv_file_name?: string | null
          cv_text?: string | null
          cv_url?: string | null
          education?: string[]
          email?: string | null
          google_scholar_url?: string | null
          headline?: string | null
          id?: string
          linkedin_url?: string | null
          location?: string | null
          name?: string
          notes?: string | null
          personal_website_url?: string | null
          phone?: string | null
          previous_companies?: string[]
          previous_roles?: string[]
          source?: string
          tags?: string[]
          teamtailor_applied_jobs?: string[]
          teamtailor_candidate_id?: string | null
          tech_area?: string | null
          tech_areas_secondary?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      team_achievement_contributors: {
        Row: {
          achievement_id: string
          created_at: string
          id: string
          person_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          created_at?: string
          id?: string
          person_id: string
        }
        Update: {
          achievement_id?: string
          created_at?: string
          id?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_achievement_contributors_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "team_achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_achievement_contributors_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      team_achievements: {
        Row: {
          achieved_on: string
          achievement_type: string
          created_at: string
          created_by: string | null
          id: string
          link: string | null
          note: string | null
          org_node_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          achieved_on: string
          achievement_type: string
          created_at?: string
          created_by?: string | null
          id?: string
          link?: string | null
          note?: string | null
          org_node_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          achieved_on?: string
          achievement_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          link?: string | null
          note?: string | null
          org_node_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_achievements_org_node_id_fkey"
            columns: ["org_node_id"]
            isOneToOne: false
            referencedRelation: "org_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      teamtailor_job_mappings: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          role_id: string
          tt_job_id: string
          tt_job_title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          role_id: string
          tt_job_id: string
          tt_job_title?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          role_id?: string
          tt_job_id?: string
          tt_job_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teamtailor_job_mappings_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_offer_request: {
        Args: { p_actor: string; p_offer: string }
        Returns: undefined
      }
      mutate_offer_request: {
        Args: {
          p_actor: string
          p_candidate: string
          p_command: string
          p_expected: number
          p_note?: string
          p_payload?: Json
        }
        Returns: string
      }
      onboard_accepted_offer: {
        Args: { p_offer: string; p_today: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
