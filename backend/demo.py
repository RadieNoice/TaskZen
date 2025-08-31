from supabase import create_client,Client  
import os
from dotenv import load_dotenv
load_dotenv()
supabase :Client =create_client(os.getenv("SUPABASE_URL"),os.getenv("SUPABASE_KEY"))

#insert row
# new_row={'first_name':'Kumar'}
# supabase.table('demo table').insert(new_row).execute()

#update 
# new_row={'first_name':'Dhilip'}
# supabase.table('demo table').update(new_row).eq('id',2).execute()

#delete
supabase.table('demo table').delete().eq('id',2).execute()
results=supabase.table("demo table").select('*').execute()
print(results)