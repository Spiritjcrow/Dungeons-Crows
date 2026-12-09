#if UNITY_EDITOR
using System;
using DungeonsCrows.Presentation;
using UnityEditor;
using UnityEngine;

namespace DungeonsCrows.EditorTools
{
    /// <summary>
    /// Uses audited zero-cost CC0 art when Unity has a compatible GLB importer.
    /// If the assets are not imported as GameObjects, the working procedural
    /// Alpha 4 fallback remains intact.
    /// </summary>
    public static class Alpha4Cc0AssetBinder
    {
        public const string ManPath =
            "Assets/Crows/ThirdParty/CC0/Quaternius/man.glb";
        public const string RangerPath =
            "Assets/Crows/ThirdParty/CC0/Quaternius/ranger.glb";
        public const string HeadgearPath =
            "Assets/Crows/ThirdParty/CC0/LostStorm/headgear.glb";
        public const string BatPath =
            "Assets/Crows/ThirdParty/CC0/Quaternius/bat.glb";
        public const string SpiderPath =
            "Assets/Crows/ThirdParty/CC0/Quaternius/spider.glb";

        private const string PlayerFallbackName =
            "[PLACEHOLDER] Corvid Warrior Visual";
        private const string WardenName =
            "[PLACEHOLDER] Crowbound Warden";
        private const string BoneRookName =
            "[PLACEHOLDER] Bone Rook";
        private const string BlackRookName =
            "[PLACEHOLDER] Black Rook";

        [MenuItem("Dungeons & Crows/Validate Zero-Cost CC0 Art")]
        public static void ValidateFromMenu()
        {
            bool ready = HasImportedHumanoidBase();

            if (ready)
            {
                Debug.Log(
                    "Dungeons & Crows CC0 art base is import-ready: " +
                    "humanoid body and Ranger outfit resolve as GameObjects.");
            }
            else
            {
                Debug.LogWarning(
                    "Dungeons & Crows CC0 GLB files are present and licensed, " +
                    "but Unity does not currently resolve them as GameObject assets. " +
                    "Install/enable a Unity 6-compatible GLB importer before expecting " +
                    "automatic mesh replacement. Procedural corvid fallbacks remain active.");
            }
        }

        public static bool HasImportedHumanoidBase()
        {
            return LoadPrefab(ManPath) != null &&
                   LoadPrefab(RangerPath) != null;
        }

        public static bool TryUpgradePlayer(GameObject player)
        {
            if (player == null)
                return false;

            GameObject bodyPrefab = LoadPrefab(ManPath);
            GameObject outfitPrefab = LoadPrefab(RangerPath);

            if (bodyPrefab == null || outfitPrefab == null)
            {
                WarnImporterOnce("player");
                return false;
            }

            Transform fallback =
                FindDescendant(player.transform, PlayerFallbackName);

            GameObject visualRoot =
                new GameObject("[CC0] Corvid Warrior Production Base");
            visualRoot.transform.SetParent(player.transform, false);
            visualRoot.transform.localPosition = Vector3.zero;
            visualRoot.transform.localRotation = Quaternion.identity;
            visualRoot.transform.localScale = Vector3.one;

            InstantiateAsset(
                bodyPrefab,
                visualRoot.transform,
                "CC0 Humanoid Rig");
            InstantiateAsset(
                outfitPrefab,
                visualRoot.transform,
                "CC0 Ranger/Warden Outfit");

            GameObject headgearPrefab = LoadPrefab(HeadgearPath);
            if (headgearPrefab != null)
            {
                GameObject headgear = InstantiateAsset(
                    headgearPrefab,
                    visualRoot.transform,
                    "CC0 Headgear Set");
                headgear.transform.localScale = Vector3.one;
            }

            CreateOriginalCorvidOverlay(
                visualRoot.transform,
                new Color(0.025f, 0.028f, 0.035f),
                1f);

            visualRoot.AddComponent<ProceduralActorMotion>();

            if (fallback != null)
                UnityEngine.Object.DestroyImmediate(
                    fallback.gameObject);

            return true;
        }

        public static int UpgradeEnemyProxies(
            ChapterEnemyPresenter presenter)
        {
            if (presenter == null)
                return 0;

            GameObject bodyPrefab = LoadPrefab(ManPath);
            GameObject outfitPrefab = LoadPrefab(RangerPath);

            if (bodyPrefab == null || outfitPrefab == null)
            {
                WarnImporterOnce("chapter enemies");
                return 0;
            }

            int upgraded = 0;

            upgraded += TryUpgradeEnemy(
                presenter.transform,
                WardenName,
                bodyPrefab,
                outfitPrefab,
                new Color(0.22f, 0.07f, 0.055f),
                1f,
                false);

            upgraded += TryUpgradeEnemy(
                presenter.transform,
                BoneRookName,
                bodyPrefab,
                outfitPrefab,
                new Color(0.42f, 0.37f, 0.28f),
                1.08f,
                false);

            upgraded += TryUpgradeEnemy(
                presenter.transform,
                BlackRookName,
                bodyPrefab,
                outfitPrefab,
                new Color(0.12f, 0.045f, 0.18f),
                1.18f,
                true);

            return upgraded;
        }

        private static int TryUpgradeEnemy(
            Transform searchRoot,
            string enemyName,
            GameObject bodyPrefab,
            GameObject outfitPrefab,
            Color corvidColor,
            float visualScale,
            bool addHeadgear)
        {
            Transform enemy = FindDescendant(
                searchRoot,
                enemyName);

            if (enemy == null)
                return 0;

            Transform oldBody = FindDescendant(
                enemy,
                "Body");

            if (oldBody != null)
                UnityEngine.Object.DestroyImmediate(
                    oldBody.gameObject);

            GameObject visualRoot =
                new GameObject("[CC0] Imported Humanoid Base");
            visualRoot.transform.SetParent(enemy, false);
            visualRoot.transform.localPosition = Vector3.zero;
            visualRoot.transform.localRotation = Quaternion.identity;
            visualRoot.transform.localScale =
                Vector3.one * visualScale;

            InstantiateAsset(
                bodyPrefab,
                visualRoot.transform,
                "CC0 Enemy Humanoid Rig");

            InstantiateAsset(
                outfitPrefab,
                visualRoot.transform,
                "CC0 Enemy Ranger/Warden Outfit");

            if (addHeadgear)
            {
                GameObject headgearPrefab =
                    LoadPrefab(HeadgearPath);

                if (headgearPrefab != null)
                {
                    InstantiateAsset(
                        headgearPrefab,
                        visualRoot.transform,
                        "CC0 Boss Headgear");
                }
            }

            CreateOriginalCorvidOverlay(
                visualRoot.transform,
                corvidColor,
                visualScale);

            return 1;
        }

        private static GameObject InstantiateAsset(
            GameObject prefab,
            Transform parent,
            string instanceName)
        {
            GameObject instance =
                PrefabUtility.InstantiatePrefab(
                    prefab) as GameObject;

            if (instance == null)
            {
                instance =
                    UnityEngine.Object.Instantiate(prefab);
            }

            instance.name = instanceName;
            instance.transform.SetParent(parent, false);
            instance.transform.localPosition = Vector3.zero;
            instance.transform.localRotation = Quaternion.identity;
            instance.transform.localScale = Vector3.one;
            return instance;
        }

        private static void CreateOriginalCorvidOverlay(
            Transform parent,
            Color color,
            float scale)
        {
            Material material =
                GetOrCreateCorvidMaterial(
                    color,
                    parent.name);

            GameObject head =
                GameObject.CreatePrimitive(
                    PrimitiveType.Sphere);
            head.name = "D&C Corvid Head";
            head.transform.SetParent(parent, false);
            head.transform.localPosition =
                new Vector3(0f, 1.72f, 0.06f) / scale;
            head.transform.localScale =
                new Vector3(0.58f, 0.52f, 0.64f) / scale;
            SetMaterialAndRemoveCollider(head, material);

            GameObject beak =
                GameObject.CreatePrimitive(
                    PrimitiveType.Cube);
            beak.name = "D&C Beak";
            beak.transform.SetParent(parent, false);
            beak.transform.localPosition =
                new Vector3(0f, 1.69f, -0.43f) / scale;
            beak.transform.localRotation =
                Quaternion.Euler(10f, 0f, 0f);
            beak.transform.localScale =
                new Vector3(0.22f, 0.16f, 0.58f) / scale;
            SetMaterialAndRemoveCollider(beak, material);

            GameObject leftWing =
                GameObject.CreatePrimitive(
                    PrimitiveType.Cube);
            leftWing.name = "D&C Left Feather Mantle";
            leftWing.transform.SetParent(parent, false);
            leftWing.transform.localPosition =
                new Vector3(-0.42f, 1.3f, 0.14f) / scale;
            leftWing.transform.localRotation =
                Quaternion.Euler(8f, 0f, -18f);
            leftWing.transform.localScale =
                new Vector3(0.2f, 0.7f, 0.44f) / scale;
            SetMaterialAndRemoveCollider(
                leftWing,
                material);

            GameObject rightWing =
                UnityEngine.Object.Instantiate(
                    leftWing,
                    parent);
            rightWing.name = "D&C Right Feather Mantle";
            rightWing.transform.localPosition =
                new Vector3(0.42f, 1.3f, 0.14f) / scale;
            rightWing.transform.localRotation =
                Quaternion.Euler(8f, 0f, 18f);
        }

        private static Material GetOrCreateCorvidMaterial(
            Color color,
            string ownerName)
        {
            Shader shader =
                Shader.Find(
                    "Universal Render Pipeline/Lit") ??
                Shader.Find("Standard");

            Material material =
                new Material(shader)
                {
                    name =
                        "D&C Corvid Overlay - " +
                        ownerName
                };

            material.color = color;

            if (material.HasProperty("_Metallic"))
                material.SetFloat(
                    "_Metallic",
                    0.18f);

            if (material.HasProperty("_Smoothness"))
                material.SetFloat(
                    "_Smoothness",
                    0.42f);

            return material;
        }

        private static void SetMaterialAndRemoveCollider(
            GameObject gameObject,
            Material material)
        {
            Renderer renderer =
                gameObject.GetComponent<Renderer>();

            if (renderer != null)
                renderer.sharedMaterial = material;

            Collider collider =
                gameObject.GetComponent<Collider>();

            if (collider != null)
                UnityEngine.Object.DestroyImmediate(
                    collider);
        }

        private static GameObject LoadPrefab(string path)
        {
            GameObject imported =
                AssetDatabase.LoadAssetAtPath<GameObject>(
                    path);

            if (imported != null)
                return imported;

            AssetDatabase.ImportAsset(
                path,
                ImportAssetOptions.ForceUpdate);

            return AssetDatabase.LoadAssetAtPath<GameObject>(
                path);
        }

        private static Transform FindDescendant(
            Transform root,
            string name)
        {
            if (root == null)
                return null;

            if (string.Equals(
                    root.name,
                    name,
                    StringComparison.Ordinal))
            {
                return root;
            }

            for (int i = 0;
                 i < root.childCount;
                 i++)
            {
                Transform found =
                    FindDescendant(
                        root.GetChild(i),
                        name);

                if (found != null)
                    return found;
            }

            return null;
        }

        private static bool _warnedImporter;

        private static void WarnImporterOnce(
            string target)
        {
            if (_warnedImporter)
                return;

            _warnedImporter = true;

            Debug.LogWarning(
                "CC0 binary art is present for " +
                target +
                ", but Unity has not imported the GLBs as GameObjects. " +
                "Procedural Alpha 4 visuals remain active until a compatible " +
                "Unity 6 GLB importer is installed and verified.");
        }
    }
}
#endif
