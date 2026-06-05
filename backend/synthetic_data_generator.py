import pandas as pd
import numpy as np
import os

def generate_pmgsy_data(n_samples=5000, output_path="pmgsy_dataset.csv"):
    np.random.seed(42)
    
    # 1. State names and baseline distributions
    states = [
        "Bihar", "Uttar Pradesh", "Chhattisgarh", "Jharkhand", 
        "Madhya Pradesh", "Odisha", "Assam", "Rajasthan", "Jammu & Kashmir"
    ]
    
    # Probabilities of projects being in each state
    state_probs = [0.15, 0.18, 0.12, 0.10, 0.15, 0.12, 0.08, 0.06, 0.04]
    
    # Generate random features
    data = []
    
    for i in range(n_samples):
        state = np.random.choice(states, p=state_probs)
        
        # Determine Scheme based on geographical and typical properties to create learnable relationships
        # We want to classify into: PMGSY-I, PMGSY-II, RCPLWEA, Other
        
        # Decide scheme
        rand_val = np.random.rand()
        if state in ["Chhattisgarh", "Jharkhand", "Odisha"] and rand_val < 0.45:
            scheme = "RCPLWEA"  # High concentration in LWE affected states
        elif rand_val < 0.40:
            scheme = "PMGSY-I"
        elif rand_val < 0.80:
            scheme = "PMGSY-II"
        else:
            scheme = "Other"
            
        # 2. Road Length (km) based on scheme
        if scheme == "PMGSY-I":
            # PMGSY-I usually has shorter to medium connection roads
            road_length = np.random.gamma(shape=3.0, scale=0.8) + 0.5
        elif scheme == "PMGSY-II":
            # PMGSY-II upgrades existing routes, tends to be longer
            road_length = np.random.gamma(shape=5.0, scale=1.5) + 3.0
        elif scheme == "RCPLWEA":
            # RCPLWEA has medium roads in critical locations
            road_length = np.random.gamma(shape=4.0, scale=1.0) + 1.5
        else:
            # Other (PMGSY-III/Bridges/etc.) can be long or very short (just a bridge)
            road_length = np.random.gamma(shape=6.0, scale=2.0) + 5.0
            
        road_length = round(road_length, 2)
        
        # 3. Bridge Length (km)
        # Most projects are just roads, but some have bridges (especially "Other" or RCPLWEA)
        has_bridge = np.random.choice([0, 1], p=[0.92, 0.08])
        if has_bridge:
            if scheme == "Other":
                bridge_length = np.random.uniform(0.05, 0.6)
            else:
                bridge_length = np.random.uniform(0.01, 0.2)
        else:
            bridge_length = 0.0
            
        bridge_length = round(bridge_length, 3)
        
        # 4. Sanction Cost (INR)
        # Cost depends strongly on road_length, bridge_length, and scheme
        # PMGSY-I: Base cost around 40 Lakhs/km (4.0M INR/km)
        # PMGSY-II: Base cost around 65 Lakhs/km (6.5M INR/km)
        # RCPLWEA: Higher cost due to security and security overheads (85 Lakhs/km)
        # Other: Mixed, high bridge cost
        
        if scheme == "PMGSY-I":
            cost_per_km = np.random.normal(4000000, 200000)
        elif scheme == "PMGSY-II":
            cost_per_km = np.random.normal(6500000, 300000)
        elif scheme == "RCPLWEA":
            cost_per_km = np.random.normal(8500000, 400000)
        else:
            cost_per_km = np.random.normal(10500000, 500000)
            
        # Bridge cost is much higher (e.g. 6 Crore/km or 60,000,000 INR/km)
        bridge_cost = bridge_length * 60000000
        
        sanction_cost = (road_length * cost_per_km) + bridge_cost
        # Add random scaling factor for natural variance
        sanction_cost = sanction_cost * np.random.uniform(0.92, 1.08)
        sanction_cost = int(round(sanction_cost, -3)) # Round to nearest thousand
        
        # 5. Physical Progress (%)
        # Let's say older schemes (PMGSY-I) are mostly complete, RCPLWEA has more delays
        if scheme == "PMGSY-I":
            physical_progress = np.random.choice(
                [100, np.random.uniform(70, 100), np.random.uniform(0, 70)], 
                p=[0.75, 0.20, 0.05]
            )
        elif scheme == "PMGSY-II":
            physical_progress = np.random.choice(
                [100, np.random.uniform(40, 100), np.random.uniform(0, 40)], 
                p=[0.50, 0.40, 0.10]
            )
        elif scheme == "RCPLWEA":
            physical_progress = np.random.choice(
                [100, np.random.uniform(20, 100), np.random.uniform(0, 20)], 
                p=[0.30, 0.50, 0.20]
            )
        else:
            physical_progress = np.random.choice(
                [100, np.random.uniform(30, 100), np.random.uniform(0, 30)], 
                p=[0.40, 0.45, 0.15]
            )
            
        physical_progress = round(physical_progress, 2)
        
        # 6. Expenditure (INR)
        # Expenditure correlates with physical progress
        # If progress is 100%, expenditure is close to sanction cost (sometimes slightly over or under)
        progress_ratio = physical_progress / 100.0
        expenditure = sanction_cost * progress_ratio * np.random.uniform(0.90, 1.10)
        
        # Adjust expenditure bounds
        if physical_progress == 0:
            expenditure = 0
        elif expenditure > sanction_cost * 1.3:
            expenditure = sanction_cost * 1.3
        expenditure = int(round(expenditure, -3))
        
        # 7. Project Status
        if physical_progress == 100:
            project_status = "Completed"
        elif physical_progress > 0:
            project_status = "In Progress"
        else:
            project_status = "Sanctioned"
            
        # 8. Delay Risk (Target for secondary model)
        # Risk factors: RCPLWEA scheme, low progress despite high expenditure ratio,
        # specific LWE states, high cost projects
        utilization = (expenditure / sanction_cost) if sanction_cost > 0 else 0
        
        # Logic to assign risk
        risk_score = 0.0
        if scheme == "RCPLWEA":
            risk_score += 0.3
        if state in ["Chhattisgarh", "Jharkhand"]:
            risk_score += 0.15
        if physical_progress < 40 and utilization > 0.6:
            risk_score += 0.45 # High budget spent but low progress
        if sanction_cost > 50000000:
            risk_score += 0.15 # Large budget complexity
            
        # Random noise
        risk_score += np.random.normal(0, 0.1)
        
        if risk_score > 0.6:
            delay_risk = "High"
        elif risk_score > 0.35:
            delay_risk = "Medium"
        else:
            delay_risk = "Low"
            
        data.append({
            "road_length": road_length,
            "bridge_length": bridge_length,
            "sanction_cost": sanction_cost,
            "expenditure": expenditure,
            "physical_progress": physical_progress,
            "state": state,
            "project_status": project_status,
            "scheme": scheme,
            "delay_risk": delay_risk
        })
        
    df = pd.DataFrame(data)
    df.to_csv(output_path, index=False)
    print(f"Successfully generated {n_samples} samples and saved to {output_path}")
    print(df["scheme"].value_counts())
    return df

if __name__ == "__main__":
    generate_pmgsy_data()
