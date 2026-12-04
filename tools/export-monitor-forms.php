<?php
/** Rebuild assets/lab-management-release.js with PHP 8.4+ and a checkout of server-v1.5.2.
 * php tools/export-monitor-forms.php /path/to/custos/server > assets/lab-management-release.js
 * The website serves the generated forms without PHP or a database.
 */
declare(strict_types=1);
$root = realpath($argv[1]);
if (!$root || !is_file("$root/templates/tasks/_form.php")) throw new RuntimeException('Expected CUSTOS Monitor server directory');
spl_autoload_register(function(string $class) use ($root) {
    if (str_starts_with($class, 'Custos\\')) require $root.'/src/'.str_replace('\\','/',substr($class,7)).'.php';
});
function e(mixed $v): string { return htmlspecialchars((string)$v, ENT_QUOTES|ENT_SUBSTITUTE, 'UTF-8'); }
function t(string $key, array $params = []): string {
    global $words;
    if (!isset($words[$key])) throw new RuntimeException('Missing translation: '.$key);
    $s = $words[$key];
    foreach ($params as $k => $v) $s=str_replace('{'.$k.'}', (string)$v, $s);
    return $s;
}
function icon(string $name): string { return '<span data-release-icon="'.e($name).'"></span>'; }
function checked(bool $v): string { return $v?' checked':''; }
function selected(mixed $v, mixed $target): string { return checked((string)$v===(string)$target) ? ' selected':''; }
function db_servers_label(array $t): string { return ''; }
function fmt_bytes(int $v): string { $i=0; while($v>=1024) {$v/=1024;$i++;} return $v.' '.t(['unit.b','unit.kb','unit.mb','unit.gb'][$i]); }
function editor(string $root, ?string $edition = null): string {
    $templateMode = $edition === null;
    $agent = $templateMode ? null : ['edition' => $edition, 'cloud_destinations' => true];
    $task=Custos\Domain\TaskForm::defaults($agent);
    if ($templateMode) {
        $task['backup_type']='full';
        $task['sources']=[['kind'=>'folder','path'=>'','recursive'=>true]];
        $task['destinations']=[['kind'=>'local','path'=>'']];
    }
    $errors=$credentials=[]; $readOnly=false;
    ob_start(); require $root.'/templates/tasks/_form.php'; return trim(ob_get_clean());
}
// Intern repeated HTML tags across platforms and locales to keep the static bundle small.
$pieces=$indices=$forms=[];
foreach (['ru','en'] as $lang) {
    $words=require "$root/lang/$lang.php";
    foreach (['template'=>null, 'windows'=>'', 'legacy'=>'legacy', 'macos'=>'macos', 'linux'=>'linux'] as $kind=>$edition) {
        $html=preg_replace('/>\s+</u','><',editor($root, $edition));
        $list=[];
        foreach (preg_split('/(?<=>)(?=<)/u', $html) as $piece) {
            if (!isset($indices[$piece])) {$indices[$piece]=count($pieces);$pieces[]=$piece;}
            $list[]=$indices[$piece];
        }
        $forms[$lang][$kind]=$list;
    }
}
$flags=JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR;
echo "/* Generated with tools/export-monitor-forms.php from CUSTOS Monitor 1.5.2. */\n(() => {\nconst html = ",json_encode($pieces, $flags),";\nconst forms = ",json_encode($forms, $flags),";\nwindow.CustosMonitorForms = (lang, kind) => forms[lang][kind].map(id => html[id]).join('');\n})();\n";
