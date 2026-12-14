// Staging-only Neon transport. Database grants enforce authorization.
const RPC=Object.freeze({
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
  "terravale_divine_canon_dm_state": [
    "target_character"
  ],
  "terravale_divine_canon_offers_player_state": [
    "target_character"
  ],
  "terravale_divine_canon_player_state": [
    "target_character"
  ],
  "terravale_divine_dm_relationship_state": [
    "target_campaign"
  ],
  "terravale_divine_dm_state": [
    "target_character"
  ],
  "terravale_divine_player_state": [
    "target_character"
  ],
  "terravale_dm_grant_proficiency_choice": [
    "target_character",
    "proficiency_kind",
    "choice_pool",
    "number_of_choices",
    "purpose"
  ],
  "terravale_get_user_preferences": [],
  "terravale_item_rest": [
    "target_character",
    "rest_kind"
  ],
  "terravale_list_campaign_parties": [
    "p_campaign"
  ],
  "terravale_neon_health_v1": [
    "p_character",
    "p_expected_updated_at",
    "p_hp",
    "p_temp_hp"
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
  "terravale_set_campaign_spell_policy": [
    "p_campaign",
    "p_ruleset",
    "p_override",
    "p_editions",
    "p_expected_revision"
  ],
  "terravale_set_tutorial_progress": [
    "new_step",
    "finish"
  ],
  "terravale_set_user_appearance": [
    "new_theme",
    "new_variant"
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
