// Staging-only Neon transport. Database grants enforce authorization.
const RPC=Object.freeze({
  "create_campaign_join_code": [
    "target_campaign",
    "days_valid",
    "allowed_uses"
  ],
  "join_campaign_by_code": [
    "given_code"
  ],
  "terravale_assign_campaign_party": [
    "p_campaign",
    "p_character",
    "p_party"
  ],
  "terravale_character_owner_labels": [],
  "terravale_claim_proficiency_choice": [
    "request_id",
    "chosen_ids"
  ],
  "terravale_create_campaign_party": [
    "p_campaign",
    "p_name"
  ],
  "terravale_crimson_variant_entitlement": [],
  "terravale_current_achievement_revision": [],
  "terravale_demo_campaign_id": [],
  "terravale_demo_curator_labels": [],
  "terravale_demo_party": [],
  "terravale_divine_canon_dm_adjust_burden": [
    "target_character",
    "patron",
    "delta",
    "reason"
  ],
  "terravale_divine_canon_dm_offer": [
    "target_character",
    "target_entry",
    "terms"
  ],
  "terravale_divine_canon_dm_record_bargain": [
    "target_award",
    "consequence"
  ],
  "terravale_divine_canon_dm_resolve_offer": [
    "target_offer",
    "outcome"
  ],
  "terravale_divine_canon_dm_set_effect": [
    "target_character",
    "target_effect",
    "new_stacks",
    "note"
  ],
  "terravale_divine_canon_dm_set_relation": [
    "target_character",
    "new_entanglement",
    "reason"
  ],
  "terravale_divine_canon_dm_set_status": [
    "target_award",
    "new_status",
    "reason"
  ],
  "terravale_divine_canon_dm_state": [
    "target_character"
  ],
  "terravale_divine_canon_grant": [
    "target_character",
    "target_entry",
    "target_slot",
    "target_ability",
    "reason"
  ],
  "terravale_divine_canon_offers_player_state": [
    "target_character"
  ],
  "terravale_divine_canon_player_state": [
    "target_character"
  ],
  "terravale_divine_canon_respond_offer": [
    "target_offer",
    "accepted"
  ],
  "terravale_divine_canon_rest": [
    "target_character",
    "rest_kind"
  ],
  "terravale_divine_canon_revoke": [
    "target_award",
    "reason"
  ],
  "terravale_divine_dm_archive_list": [
    "target_campaign",
    "target_set",
    "family",
    "needle",
    "page_size",
    "page_offset"
  ],
  "terravale_divine_dm_archive_read": [
    "target_campaign",
    "target_entry"
  ],
  "terravale_divine_dm_archive_search_v282": [
    "target_campaign",
    "target_character",
    "filter_family",
    "filter_patron",
    "filter_tier",
    "filter_slot",
    "filter_availability",
    "filter_uses",
    "needle",
    "sort_by",
    "page_size",
    "page_offset"
  ],
  "terravale_divine_dm_archive_search_v285": [
    "target_campaign",
    "target_character",
    "filter_family",
    "filter_patron",
    "filter_tier",
    "filter_slot",
    "filter_availability",
    "filter_uses",
    "needle",
    "sort_by",
    "page_size",
    "page_offset",
    "filter_divinity"
  ],
  "terravale_divine_dm_grant_boon": [
    "target_character",
    "target_boon",
    "give_boon",
    "reason"
  ],
  "terravale_divine_dm_index_source_entries": [
    "target_campaign",
    "target_set",
    "entries"
  ],
  "terravale_divine_dm_relationship_config": [
    "target_campaign",
    "enable_all",
    "source_key",
    "target_key",
    "link_enabled",
    "link_impact",
    "link_every"
  ],
  "terravale_divine_dm_relationship_state": [
    "target_campaign"
  ],
  "terravale_divine_dm_save_boon": [
    "target_campaign",
    "boon_spec",
    "existing_boon",
    "archive_boon"
  ],
  "terravale_divine_dm_save_patron": [
    "target_campaign",
    "patron_spec",
    "existing_patron"
  ],
  "terravale_divine_dm_set_favour": [
    "target_character",
    "target_patron",
    "new_score",
    "reason"
  ],
  "terravale_divine_dm_set_favour_v282": [
    "target_character",
    "target_patron",
    "new_score",
    "reason",
    "apply_links"
  ],
  "terravale_divine_dm_source_add": [
    "target_campaign",
    "target_set",
    "source_path",
    "source_kind",
    "source_markdown"
  ],
  "terravale_divine_dm_source_manifest": [
    "target_campaign"
  ],
  "terravale_divine_dm_source_read": [
    "target_campaign",
    "target_source"
  ],
  "terravale_divine_dm_state": [
    "target_character"
  ],
  "terravale_divine_player_state": [
    "target_character"
  ],
  "terravale_divine_refill_boon": [
    "target_grant"
  ],
  "terravale_divine_use_boon": [
    "target_grant"
  ],
  "terravale_dm_approve_initial_character": [
    "target_character"
  ],
  "terravale_dm_approve_language": [
    "target_character",
    "language_id"
  ],
  "terravale_dm_assign_custom_feat": [
    "target_feat",
    "target_character",
    "grant_feat",
    "reason"
  ],
  "terravale_dm_decide_character_level_up": [
    "target_request",
    "approve_level"
  ],
  "terravale_dm_decide_initial_spells": [
    "p_proposal",
    "p_approve"
  ],
  "terravale_dm_decide_spell_advancement": [
    "p_request",
    "p_approve"
  ],
  "terravale_dm_edit_inventory_item": [
    "target_character",
    "item_id",
    "item_payload",
    "mechanics",
    "delete_item"
  ],
  "terravale_dm_grant_proficiency_choice": [
    "target_character",
    "proficiency_kind",
    "choice_pool",
    "number_of_choices",
    "purpose"
  ],
  "terravale_dm_save_custom_feat": [
    "target_campaign",
    "existing_feat",
    "feat_spec",
    "delete_feat"
  ],
  "terravale_dm_set_character_training": [
    "target_character",
    "training_kind",
    "proficiency_id",
    "operation",
    "selected_modes"
  ],
  "terravale_get_user_preferences": [],
  "terravale_item_action": [
    "target_character",
    "target_item",
    "operation"
  ],
  "terravale_item_rest": [
    "target_character",
    "rest_kind"
  ],
  "terravale_leave_campaign": [
    "target_campaign"
  ],
  "terravale_list_campaign_parties": [
    "p_campaign"
  ],
  "terravale_neon_campaign_create": [
    "p_name"
  ],
  "terravale_neon_campaign_spell_policy_read": [
    "p_campaign"
  ],
  "terravale_neon_campaign_update": [
    "p_campaign",
    "p_patch"
  ],
  "terravale_neon_create_character_draft": [
    "p_campaign",
    "p_name",
    "p_ancestry",
    "p_class",
    "p_backstory"
  ],
  "terravale_neon_health_v1": [
    "p_character",
    "p_expected_updated_at",
    "p_hp",
    "p_temp_hp"
  ],
  "terravale_neon_lifecycle_read": [
    "p_character"
  ],
  "terravale_neon_spellbook_workflow_read": [
    "p_character"
  ],
  "terravale_neon_staging_account_bootstrap": [],
  "terravale_neon_staging_character_preview": [],
  "terravale_neon_staging_probe": [],
  "terravale_neon_staging_sheet_extras_read": [
    "p_character_id"
  ],
  "terravale_neon_staging_sheet_read": [
    "p_character_id"
  ],
  "terravale_pin_initial_spell_rules": [
    "p_character",
    "p_editions"
  ],
  "terravale_register_ad_dismissal": [],
  "terravale_request_character_level_up": [
    "target_character"
  ],
  "terravale_save_starting_proficiencies": [
    "target_character",
    "chosen_tools",
    "chosen_languages"
  ],
  "terravale_send_item_to_dm_vault": [
    "source_character",
    "source_item_id",
    "send_quantity"
  ],
  "terravale_set_campaign_spell_policy": [
    "p_campaign",
    "p_ruleset",
    "p_override",
    "p_editions",
    "p_expected_revision"
  ],
  "terravale_set_personal_adblocker": [
    "desired_enabled"
  ],
  "terravale_set_tutorial_progress": [
    "new_step",
    "finish"
  ],
  "terravale_set_user_appearance": [
    "new_theme",
    "new_variant"
  ],
  "terravale_submit_initial_spells": [
    "p_character",
    "p_ids"
  ],
  "terravale_submit_spell_advancement": [
    "p_character",
    "p_revision",
    "p_add",
    "p_remove"
  ],
  "terravale_unlock_verdant_growth": [],
  "terravale_vault_issue_item": [
    "vault_item_id",
    "recipient_character",
    "send_quantity"
  ],
  "terravale_vault_save_item": [
    "target_campaign",
    "existing_item",
    "item_payload",
    "mechanics_payload",
    "delete_item"
  ],
  "terravale_wallet_adjust": [
    "target_character",
    "target_denomination",
    "delta_quantity",
    "purpose"
  ],
  "terravale_wallet_self_adjust": [
    "target_character",
    "target_denomination",
    "delta_quantity",
    "purpose"
  ],
  "terravale_wallet_transfer": [
    "source_character",
    "recipient_character",
    "target_denomination",
    "transfer_quantity"
  ]
});
const ENDPOINT="https://ep-young-mode-bg86754w.apirest.c-9.eu-central-1.aws.neon.tech/terravale/rest/v1";
export function createNeonGameplayClient({getAccessToken,request=globalThis.fetch}={}){
 if(typeof getAccessToken!=="function"||typeof request!=="function")throw new TypeError("Neon session required");
 return Object.freeze({async rpc(name,args={}){
 if(!Object.hasOwn(RPC,name)||!args||typeof args!=="object"||Array.isArray(args)||Object.keys(args).some(k=>!RPC[name].includes(k)))return {data:null,error:{message:"Unsupported Neon RPC"}};
 try{
 const token=await getAccessToken();
 if(typeof token!=="string"||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token))return {data:null,error:{message:"Neon sign-in required"}};
 const response=await request(ENDPOINT+"/rpc/"+name,{method:"POST",cache:"no-store",credentials:"omit",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(args)});
 if(!response.ok)return {data:null,error:{message:"Neon request failed",status:response.status}};
 const raw=await response.text();return {data:raw?JSON.parse(raw):null,error:null};
 }catch{return {data:null,error:{message:"Neon request could not complete"}};}
 }});
}
