
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "app_parameters": {
                  Row: {
                    "created_at": string,"description": string,"key": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description": string,"key": string,"updated_at"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"key"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id"?: string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"category_map": {
                  Row: {
                    "category": string,"category_group": string,"created_at": string,"is_sensitive": boolean,"is_visitable": boolean,"overture_category": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"category_group": string,"created_at"?: string,"is_sensitive": boolean,"is_visitable": boolean,"overture_category": string,"updated_at"?: string
                  }
                  Update: {
                    "category"?: string,"category_group"?: string,"created_at"?: string,"is_sensitive"?: boolean,"is_visitable"?: boolean,"overture_category"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"cities": {
                  Row: {
                    "boundary": unknown,"country_id": string,"created_at": string,"gers_id": string,"id": string,"location": unknown,"name": string,"other_names": string | null,"prominence": number,"search_name": string,"source": string,"state": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "boundary"?: unknown,"country_id": string,"created_at"?: string,"gers_id": string,"id"?: string,"location": unknown,"name": string,"other_names"?: string | null,"prominence"?: number,"search_name": string,"source"?: string,"state"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "boundary"?: unknown,"country_id"?: string,"created_at"?: string,"gers_id"?: string,"id"?: string,"location"?: unknown,"name"?: string,"other_names"?: string | null,"prominence"?: number,"search_name"?: string,"source"?: string,"state"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cities_country_id_fkey"
      columns: ["country_id"]
isOneToOne: false
      referencedRelation: "countries"
      referencedColumns: ["id"]
    }
                  ]
                },"consents": {
                  Row: {
                    "created_at": string,"granted": boolean,"id": string,"policy_version": string,"purpose": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted": boolean,"id"?: string,"policy_version": string,"purpose": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted"?: boolean,"id"?: string,"policy_version"?: string,"purpose"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"countries": {
                  Row: {
                    "boundary": unknown,"created_at": string,"id": string,"is_territory": boolean,"iso_code": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "boundary"?: unknown,"created_at"?: string,"id"?: string,"is_territory"?: boolean,"iso_code": string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "boundary"?: unknown,"created_at"?: string,"id"?: string,"is_territory"?: boolean,"iso_code"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"content_reports": {
                  Row: {
                    "created_at": string,"id": string,"reason": string,"reporter_id": string,"reviewed_at": string | null,"status": string,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"reason": string,"reporter_id"?: string,"reviewed_at"?: string | null,"status"?: string,"target_id": string,"target_type": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"reason"?: string,"reporter_id"?: string,"reviewed_at"?: string | null,"status"?: string,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "content_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"follows": {
                  Row: {
                    "created_at": string,"followee_id": string,"follower_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"followee_id": string,"follower_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"followee_id"?: string,"follower_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "follows_followee_id_fkey"
      columns: ["followee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"list_items": {
                  Row: {
                    "created_at": string,"id": string,"list_id": string,"place_id": string,"source_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"list_id": string,"place_id": string,"source_url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"list_id"?: string,"place_id"?: string,"source_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "list_items_list_id_fkey"
      columns: ["list_id"]
isOneToOne: false
      referencedRelation: "lists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "list_items_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"lists": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lists_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"marked_cities": {
                  Row: {
                    "city_id": string,"created_at": string,"user_id": string,"visited_year": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "city_id": string,"created_at"?: string,"user_id"?: string,"visited_year"?: number | null
                  }
                  Update: {
                    "city_id"?: string,"created_at"?: string,"user_id"?: string,"visited_year"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "marked_cities_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "marked_cities_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"overture_imports": {
                  Row: {
                    "added": number,"attached": number,"changed": number,"created_at": string,"flagged": number,"id": string,"in_review": number,"merged": number,"not_visitable": number,"previous_release": string | null,"ran_at": string,"reconciled": number,"release": string,"removed": number,"source": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added"?: number,"attached"?: number,"changed"?: number,"created_at"?: string,"flagged"?: number,"id"?: string,"in_review"?: number,"merged"?: number,"not_visitable"?: number,"previous_release"?: string | null,"ran_at"?: string,"reconciled"?: number,"release": string,"removed"?: number,"source"?: string,"updated_at"?: string
                  }
                  Update: {
                    "added"?: number,"attached"?: number,"changed"?: number,"created_at"?: string,"flagged"?: number,"id"?: string,"in_review"?: number,"merged"?: number,"not_visitable"?: number,"previous_release"?: string | null,"ran_at"?: string,"reconciled"?: number,"release"?: string,"removed"?: number,"source"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"events": {
                  Row: {
                    "created_at": string,"id": number,"name": string,"properties": Json,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"name": string,"properties"?: Json,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"name"?: string,"properties"?: Json,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"favorite_places": {
                  Row: {
                    "created_at": string,"place_id": string,"position": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"place_id": string,"position": number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"place_id"?: string,"position"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorite_places_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favorite_places_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"photos": {
                  Row: {
                    "alt_text": string | null,"created_at": string,"height": number,"id": string,"path": string,"position": number,"show_in_gallery": boolean,"thumbnail_path": string,"user_id": string,"visit_id": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"created_at"?: string,"height": number,"id"?: string,"path"?: never,"position"?: number,"show_in_gallery"?: boolean,"thumbnail_path"?: never,"user_id"?: string,"visit_id": string,"width": number
                  }
                  Update: {
                    "alt_text"?: string | null,"created_at"?: string,"height"?: number,"id"?: string,"path"?: never,"position"?: number,"show_in_gallery"?: boolean,"thumbnail_path"?: never,"user_id"?: string,"visit_id"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "photos_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photos_visit_id_fkey"
      columns: ["visit_id"]
isOneToOne: false
      referencedRelation: "visits"
      referencedColumns: ["id"]
    }
                  ]
                },"place_confirmations": {
                  Row: {
                    "effective_at": string,"place_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "effective_at": string,"place_id": string
                  }
                  Update: {
                    "effective_at"?: string,"place_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_confirmations_place_id_fkey"
      columns: ["place_id"]
isOneToOne: true
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_flags": {
                  Row: {
                    "created_at": string,"kind": string,"place_id": string,"resolved_at": string | null,"source": string,"status": string,"suggested_category": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"kind": string,"place_id": string,"resolved_at"?: string | null,"source"?: string,"status"?: string,"suggested_category"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"kind"?: string,"place_id"?: string,"resolved_at"?: string | null,"source"?: string,"status"?: string,"suggested_category"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_flags_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_flags_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"places": {
                  Row: {
                    "address": string | null,"category": string | null,"category_override": string | null,"city_id": string,"confidence": number | null,"created_at": string,"created_by": string | null,"gers_id": string | null,"id": string,"is_sensitive": boolean,"is_visitable": boolean,"location": unknown,"merged_gers_ids": (string)[],"merged_into_id": string | null,"name": string,"origin": string,"other_names": string | null,"overture_category": string | null,"postal_code": string | null,"search_name": string | null,"sources": (string)[],"status": string,"updated_at": string,"verified_by": string | null,"visible_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"category"?: string | null,"category_override"?: string | null,"city_id": string,"confidence"?: number | null,"created_at"?: string,"created_by"?: string | null,"gers_id"?: string | null,"id"?: string,"is_sensitive"?: boolean,"is_visitable": boolean,"location": unknown,"merged_gers_ids"?: (string)[],"merged_into_id"?: string | null,"name": string,"origin"?: string,"other_names"?: string | null,"overture_category"?: string | null,"postal_code"?: string | null,"search_name"?: never,"sources"?: (string)[],"status"?: string,"updated_at"?: string,"verified_by"?: string | null,"visible_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"category"?: string | null,"category_override"?: string | null,"city_id"?: string,"confidence"?: number | null,"created_at"?: string,"created_by"?: string | null,"gers_id"?: string | null,"id"?: string,"is_sensitive"?: boolean,"is_visitable"?: boolean,"location"?: unknown,"merged_gers_ids"?: (string)[],"merged_into_id"?: string | null,"name"?: string,"origin"?: string,"other_names"?: string | null,"overture_category"?: string | null,"postal_code"?: string | null,"search_name"?: never,"sources"?: (string)[],"status"?: string,"updated_at"?: string,"verified_by"?: string | null,"visible_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "places_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_merged_into_id_fkey"
      columns: ["merged_into_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "bio": string | null,"created_at": string,"id": string,"is_private": boolean,"name": string,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string | null,"created_at"?: string,"id": string,"is_private"?: boolean,"name": string,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "bio"?: string | null,"created_at"?: string,"id"?: string,"is_private"?: boolean,"name"?: string,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles_private": {
                  Row: {
                    "age_confirmed_at": string,"created_at": string,"default_visibility": string,"home_city_id": string,"show_home_city": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_confirmed_at"?: string,"created_at"?: string,"default_visibility"?: string,"home_city_id": string,"show_home_city"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "age_confirmed_at"?: string,"created_at"?: string,"default_visibility"?: string,"home_city_id"?: string,"show_home_city"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_private_home_city_id_fkey"
      columns: ["home_city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
                  ]
                },"tags": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"kind": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"is_active"?: boolean,"kind": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"kind"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"trips": {
                  Row: {
                    "closes_at": string,"created_at": string,"id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closes_at": string,"created_at"?: string,"id"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "closes_at"?: string,"created_at"?: string,"id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trips_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"visit_tags": {
                  Row: {
                    "tag_id": string,"visit_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "tag_id": string,"visit_id": string
                  }
                  Update: {
                    "tag_id"?: string,"visit_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visit_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_tags_visit_id_fkey"
      columns: ["visit_id"]
isOneToOne: false
      referencedRelation: "visits"
      referencedColumns: ["id"]
    }
                  ]
                },"visits": {
                  Row: {
                    "created_at": string,"id": string,"is_resident": boolean,"place_id": string,"publish_at": string,"publish_on": string | null,"rating": number,"trip_id": string | null,"updated_at": string,"user_id": string,"visibility": string,"visited_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_resident": boolean,"place_id": string,"publish_at": string,"publish_on"?: never,"rating": number,"trip_id"?: string | null,"updated_at"?: string,"user_id"?: string,"visibility": string,"visited_on": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_resident"?: boolean,"place_id"?: string,"publish_at"?: string,"publish_on"?: never,"rating"?: number,"trip_id"?: string | null,"updated_at"?: string,"user_id"?: string,"visibility"?: string,"visited_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visits_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visits_trip_id_user_id_fkey"
      columns: ["trip_id","user_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "visits_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "feed_visits": {
                  Row: {
                    "id": string,"place_id": string,"rating": number,"user_id": string,"visited_on": string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visits_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visits_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "close_trip":
{ Args: { "p_trip_id": string }; Returns: undefined
                           },
"complete_signup":
{ Args: { "p_age_confirmed": boolean,"p_granted_purposes"?: (string)[],"p_home_city_id": string,"p_name": string,"p_policy_accepted": boolean,"p_username": string }; Returns: undefined
                           },
"create_visit":
{ Args: { "p_place_id": string,"p_rating": number,"p_tag_ids"?: (string)[],"p_visibility"?: string,"p_visited_on": string }; Returns: {
              "id": string,"publish_on": string,"visibility": string
            }[]
                           },
"create_visit_at_new_place":
{ Args: { "p_category": string,"p_device_latitude"?: number,"p_device_longitude"?: number,"p_latitude": number,"p_longitude": number,"p_name": string,"p_rating": number,"p_tag_ids"?: (string)[],"p_visibility"?: string,"p_visited_on": string }; Returns: {
              "id": string,"is_verified": boolean,"place_id": string,"publish_on": string,"visibility": string
            }[]
                           },
"delete_my_account":
{ Args: { "p_username": string }; Returns: undefined
                           },
"export_my_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"flag_place":
{ Args: { "p_kind": string,"p_place_id": string,"p_suggested_category"?: string }; Returns: undefined
                           },
"limit_api_writes":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"my_marked_cities":
{ Args: Record<PropertyKey, never>; Returns: {
              "city_id": string,"country_code": string,"country_name": string,"is_territory": boolean,"latitude": number,"longitude": number,"name": string,"state": string,"visited_year": number
            }[]
                           },
"follow_counts":
{ Args: { "p_username": string }; Returns: {
              "followers": number,"following": number
            }[]
                           },
"track_event":
{ Args: { "p_name": string }; Returns: undefined
                           },
"trending_places":
{ Args: Record<PropertyKey, never>; Returns: {
              "category": string,"city_name": string,"name": string,"people": number,"photo_alt_text": string | null,"photo_height": number | null,"photo_id": string | null,"photo_path": string | null,"photo_thumbnail_path": string | null,"photo_width": number | null,"place_id": string
            }[]
                           },
"my_blocked_people":
{ Args: Record<PropertyKey, never>; Returns: {
              "name": string,"user_id": string,"username": string
            }[]
                           },
"my_photo_files":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"my_published_visits":
{ Args: Record<PropertyKey, never>; Returns: {
              "visit_id": string
            }[]
                           },
"my_visit_publish_on":
{ Args: { "p_visit_id": string }; Returns: string
                           },
"first_to_register_visits":
{ Args: { "p_username": string }; Returns: {
              "visit_id": string
            }[]
                           },
"my_visited_places":
{ Args: Record<PropertyKey, never>; Returns: {
              "away_visit_count": number,"category": string,"city_id": string,"city_latitude": number,"city_longitude": number,"city_name": string,"city_state": string,"country_code": string,"is_closed": boolean,"is_resident": boolean,"last_visited_on": string,"latitude": number,"longitude": number,"name": string,"place_id": string,"rating": number,"visit_count": number
            }[]
                           },
"nearby_places":
{ Args: { "p_latitude": number,"p_longitude": number }; Returns: {
              "address": string,"category": string,"distance_meters": number,"id": string,"is_sensitive": boolean,"is_verified": boolean,"is_visitable": boolean,"name": string
            }[]
                           },
"profile_map":
{ Args: { "p_username": string }; Returns: {
              "city_id": string,"country_code": string,"country_name": string,"latitude": number,"longitude": number,"name": string,"places": number,"state": string
            }[]
                           },
"profile_summary":
{ Args: { "p_username": string }; Returns: {
              "cities": number,"countries": number,"home_city_name": string,"home_city_state": string,"name": string,"places": number,"travel_visits": number,"user_id": string,"username": string,"visits": number
            }[]
                           },
"publish_visit_now":
{ Args: { "p_visit_id": string }; Returns: string
                           },
"search_cities":
{ Args: { "p_query": string }; Returns: {
              "id": string,"name": string,"state": string
            }[]
                           },
"search_places":
{ Args: { "p_latitude"?: number,"p_longitude"?: number,"p_query": string }; Returns: {
              "address": string,"category": string,"distance_meters": number,"id": string,"is_sensitive": boolean,"is_verified": boolean,"is_visitable": boolean,"name": string
            }[]
                           },
"search_world_cities":
{ Args: { "p_query": string }; Returns: {
              "country_code": string,"country_name": string,"id": string,"name": string,"state": string
            }[]
                           },
"set_consent":
{ Args: { "p_granted": boolean,"p_purpose": string }; Returns: undefined
                           },
"set_favorite_places":
{ Args: { "p_place_ids": string[] }; Returns: undefined
                           },
"similar_places":
{ Args: { "p_latitude": number,"p_longitude": number,"p_name": string }; Returns: {
              "address": string,"category": string,"distance_meters": number,"id": string,"is_sensitive": boolean,"is_verified": boolean,"is_visitable": boolean,"name": string
            }[]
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
